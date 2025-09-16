package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"math/rand"
	"net"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"
)

// SortOption represents a single option to be sorted
type SortOption struct {
	ID   int    `json:"id"`
	Text string `json:"text"`
}

// ClientSubmission represents client info and submission time
type ClientSubmission struct {
	Name      string    `json:"name"` // 提交者姓名（必须是选项之一）
	IP        string    `json:"ip"`
	UserAgent string    `json:"user_agent"`
	Timestamp time.Time `json:"timestamp"`
}

// SortResult represents the current sorting result
type SortResult struct {
	Options     []SortOption       `json:"options"`
	Submissions []ClientSubmission `json:"submissions"`
	Counts      map[int]int        `json:"counts"` // option_id -> count
}

// AppData holds the application state
type AppData struct {
	Options     []SortOption `json:"options"`
	Results     SortResult   `json:"results"`
	mutex       sync.RWMutex
	optionsFile string
	resultsFile string
}

var app *AppData

// loadOptionsFromTXT loads options from a text file
func loadOptionsFromTXT(filename string) ([]SortOption, error) {
	data, err := os.ReadFile(filename)
	if err != nil {
		return nil, fmt.Errorf("failed to read options file: %v", err)
	}

	lines := strings.Split(string(data), "\n")
	var options []SortOption

	for i, line := range lines {
		line = strings.TrimSpace(line)
		if line != "" {
			options = append(options, SortOption{
				ID:   i + 1,
				Text: line,
			})
		}
	}

	if len(options) == 0 {
		return nil, fmt.Errorf("no options found in file")
	}

	return options, nil
}

// loadResultsFromJSON loads results from JSON file
func loadResultsFromJSON(filename string) (*SortResult, error) {
	if _, err := os.Stat(filename); os.IsNotExist(err) {
		// Create empty results if file doesn't exist
		return &SortResult{
			Options:     []SortOption{},
			Submissions: []ClientSubmission{},
			Counts:      make(map[int]int),
		}, nil
	}

	data, err := os.ReadFile(filename)
	if err != nil {
		return nil, fmt.Errorf("failed to read results file: %v", err)
	}

	var results SortResult
	if err := json.Unmarshal(data, &results); err != nil {
		return nil, fmt.Errorf("failed to parse results file: %v", err)
	}

	if results.Counts == nil {
		results.Counts = make(map[int]int)
	}

	return &results, nil
}

// saveResultsToJSON saves current results to JSON file
func (app *AppData) saveResultsToJSON() error {
	app.mutex.RLock()
	defer app.mutex.RUnlock()

	data, err := json.MarshalIndent(app.Results, "", "  ")
	if err != nil {
		return fmt.Errorf("failed to marshal results: %v", err)
	}

	if err := os.WriteFile(app.resultsFile, data, 0644); err != nil {
		return fmt.Errorf("failed to write results file: %v", err)
	}

	return nil
}

// validateOptionsMatch checks if options in TXT and JSON files match
func validateOptionsMatch(txtOptions []SortOption, jsonResults *SortResult) error {
	if len(jsonResults.Options) == 0 {
		// If JSON has no options, copy from TXT
		jsonResults.Options = txtOptions
		return nil
	}

	if len(txtOptions) != len(jsonResults.Options) {
		return fmt.Errorf("option count mismatch: TXT has %d options, JSON has %d options",
			len(txtOptions), len(jsonResults.Options))
	}

	// Check if options match by text content
	txtMap := make(map[string]bool)
	for _, opt := range txtOptions {
		txtMap[opt.Text] = true
	}

	for _, opt := range jsonResults.Options {
		if !txtMap[opt.Text] {
			return fmt.Errorf("option mismatch: '%s' found in JSON but not in TXT", opt.Text)
		}
	}

	return nil
}

// getClientIP extracts client IP from request
func getClientIP(r *http.Request) string {
	// Check X-Real-IP header
	if ip := r.Header.Get("X-Real-IP"); ip != "" {
		return ip
	}

	// Check X-Forwarded-For header
	if ips := r.Header.Get("X-Forwarded-For"); ips != "" {
		// Take the first IP
		if index := strings.Index(ips, ","); index >= 0 {
			return strings.TrimSpace(ips[:index])
		}
		return strings.TrimSpace(ips)
	}

	// Fall back to RemoteAddr
	ip, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return ip
}

// shuffleOptions creates a randomly shuffled copy of options
func shuffleOptions(options []SortOption) []SortOption {
	shuffled := make([]SortOption, len(options))
	copy(shuffled, options)

	rand.Seed(time.Now().UnixNano())
	rand.Shuffle(len(shuffled), func(i, j int) {
		shuffled[i], shuffled[j] = shuffled[j], shuffled[i]
	})

	return shuffled
}

// startHandler handles the /start endpoint
func (app *AppData) startHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Parse request body
	body, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "Failed to read request body", http.StatusBadRequest)
		return
	}

	var request struct {
		Name string `json:"name"`
	}

	if err := json.Unmarshal(body, &request); err != nil {
		http.Error(w, "Invalid JSON format", http.StatusBadRequest)
		return
	}

	if request.Name == "" {
		http.Error(w, "Name is required", http.StatusBadRequest)
		return
	}

	app.mutex.RLock()

	// 验证姓名是否是有效选项
	nameFound := false
	for _, opt := range app.Options {
		if opt.Text == request.Name {
			nameFound = true
			break
		}
	}

	if !nameFound {
		app.mutex.RUnlock()
		http.Error(w, "Invalid name: must be one of the available options", http.StatusBadRequest)
		return
	}

	// 检查该姓名是否已经提交过
	for _, submission := range app.Results.Submissions {
		if submission.Name == request.Name {
			app.mutex.RUnlock()
			http.Error(w, "This name has already submitted a ranking", http.StatusConflict)
			return
		}
	}

	// 创建排除自己的选项列表
	var filteredOptions []SortOption
	for _, opt := range app.Options {
		if opt.Text != request.Name {
			filteredOptions = append(filteredOptions, opt)
		}
	}

	// 提前释放读锁以减少锁持有时间
	app.mutex.RUnlock()

	// 随机打乱选项
	shuffledOptions := shuffleOptions(filteredOptions)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    shuffledOptions,
		"message": "Options shuffled and ready for sorting (excluding yourself)",
	})
}

// currentHandler handles the /current endpoint
func (app *AppData) currentHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// 在读锁下深拷贝所需数据，避免在解锁后读取底层切片/映射导致数据竞争
	app.mutex.RLock()
	optionsCopy := make([]SortOption, len(app.Options))
	copy(optionsCopy, app.Options)

	submissionsCopy := make([]ClientSubmission, len(app.Results.Submissions))
	copy(submissionsCopy, app.Results.Submissions)

	countsCopy := make(map[int]int, len(app.Results.Counts))
	for k, v := range app.Results.Counts {
		countsCopy[k] = v
	}
	app.mutex.RUnlock()

	totalParticipants := len(optionsCopy)
	submitted := len(submissionsCopy)
	visible := false
	if totalParticipants > 0 {
		ratio := float64(submitted) / float64(totalParticipants)
		if ratio > 0.9 { // 超过90%才显示
			visible = true
		}
	}

	var respData map[string]interface{}
	if visible {
		respData = map[string]interface{}{
			"options":          optionsCopy,
			"submission_count": submitted,
			"counts":           countsCopy,
		}
	} else {
		emptyCounts := make(map[int]int)
		respData = map[string]interface{}{
			"options":          []SortOption{},
			"submission_count": submitted,
			"counts":           emptyCounts,
		}
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"data":    respData,
		"message": func() string {
			if visible {
				return "Current sorting results"
			}
			return "Results are hidden"
		}(),
	})
}

// submitHandler handles the /submit endpoint
func (app *AppData) submitHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Parse request body
	body, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "Failed to read request body", http.StatusBadRequest)
		return
	}

	var submission struct {
		Name          string       `json:"name"`
		SortedOptions []SortOption `json:"sorted_options"`
	}

	if err := json.Unmarshal(body, &submission); err != nil {
		http.Error(w, "Invalid JSON format", http.StatusBadRequest)
		return
	}

	if submission.Name == "" {
		http.Error(w, "Name is required", http.StatusBadRequest)
		return
	}

	app.mutex.RLock()

	// 验证姓名是否是有效选项
	nameFound := false
	submitterID := 0
	for _, opt := range app.Options {
		if opt.Text == submission.Name {
			nameFound = true
			submitterID = opt.ID
			break
		}
	}

	if !nameFound {
		app.mutex.RUnlock()
		http.Error(w, "Invalid name: must be one of the available options", http.StatusBadRequest)
		return
	}

	// 检查该姓名是否已经提交过
	for _, sub := range app.Results.Submissions {
		if sub.Name == submission.Name {
			app.mutex.RUnlock()
			http.Error(w, "This name has already submitted a ranking", http.StatusConflict)
			return
		}
	}

	// 验证提交的选项数量应该是总数减1（排除自己）
	expectedCount := len(app.Options) - 1
	if len(submission.SortedOptions) != expectedCount {
		app.mutex.RUnlock()
		http.Error(w, fmt.Sprintf("Invalid submission: expected %d options (excluding yourself), got %d", expectedCount, len(submission.SortedOptions)), http.StatusBadRequest)
		return
	}

	// 验证所有选项都存在且不包含提交者自己
	optionMap := make(map[int]bool)
	for _, opt := range app.Options {
		if opt.ID != submitterID { // 排除提交者自己
			optionMap[opt.ID] = false
		}
	}

	for _, opt := range submission.SortedOptions {
		if opt.ID == submitterID {
			app.mutex.RUnlock()
			http.Error(w, "Invalid submission: cannot include yourself in the ranking", http.StatusBadRequest)
			return
		}

		if _, exists := optionMap[opt.ID]; !exists {
			app.mutex.RUnlock()
			http.Error(w, "Invalid submission: unknown or invalid option ID", http.StatusBadRequest)
			return
		}
		optionMap[opt.ID] = true
	}

	// 检查所有应包含的选项都被包含了
	for id, found := range optionMap {
		if !found {
			app.mutex.RUnlock()
			http.Error(w, fmt.Sprintf("Invalid submission: missing option ID %d", id), http.StatusBadRequest)
			return
		}
	}
	app.mutex.RUnlock()

	// Record submission
	clientInfo := ClientSubmission{
		Name:      submission.Name,
		IP:        getClientIP(r),
		UserAgent: r.Header.Get("User-Agent"),
		Timestamp: time.Now(),
	}

	app.mutex.Lock()

	// 在写锁下再次检查重复提交，避免读锁与写锁之间的竞态窗口
	for _, sub := range app.Results.Submissions {
		if sub.Name == submission.Name {
			app.mutex.Unlock()
			http.Error(w, "This name has already submitted a ranking", http.StatusConflict)
			return
		}
	}
	app.Results.Submissions = append(app.Results.Submissions, clientInfo)

	// Update counts based on position (higher position = higher rank)
	for i, opt := range submission.SortedOptions {
		// Position 0 = highest rank, gets most points
		points := len(submission.SortedOptions) - i
		app.Results.Counts[opt.ID] += points
	}
	app.mutex.Unlock()

	// Save results
	if err := app.saveResultsToJSON(); err != nil {
		log.Printf("Failed to save results: %v", err)
		// Don't fail the request, just log the error
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"message": "Submission recorded successfully",
	})
}

// initializeApp initializes the application with TXT and JSON files
func initializeApp(optionsFile, resultsFile string) (*AppData, error) {
	// Load options from TXT file
	options, err := loadOptionsFromTXT(optionsFile)
	if err != nil {
		return nil, fmt.Errorf("failed to load options: %v", err)
	}

	// Load results from JSON file
	results, err := loadResultsFromJSON(resultsFile)
	if err != nil {
		return nil, fmt.Errorf("failed to load results: %v", err)
	}

	// Validate that options match
	if err := validateOptionsMatch(options, results); err != nil {
		return nil, fmt.Errorf("validation failed: %v", err)
	}

	app := &AppData{
		Options:     options,
		Results:     *results,
		optionsFile: optionsFile,
		resultsFile: resultsFile,
	}

	// Save initial results to ensure JSON file is created/updated
	if err := app.saveResultsToJSON(); err != nil {
		return nil, fmt.Errorf("failed to save initial results: %v", err)
	}

	return app, nil
}

// setupRoutes sets up HTTP routes
func (app *AppData) setupRoutes() {
	http.HandleFunc("/start", app.startHandler)
	http.HandleFunc("/current", app.currentHandler)
	http.HandleFunc("/submit", app.submitHandler)

	// Health check endpoint
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"success": true,
			"message": "Server is healthy",
		})
	})
}

func main() {
	// Check command line arguments
	if len(os.Args) < 3 {
		log.Fatal("Usage: go run main.go <options.txt> <results.json>")
	}

	optionsFile := os.Args[1]
	resultsFile := os.Args[2]

	// Initialize application
	var err error
	app, err = initializeApp(optionsFile, resultsFile)
	if err != nil {
		log.Fatalf("Failed to initialize application: %v", err)
	}

	log.Printf("Successfully loaded %d options from %s", len(app.Options), optionsFile)
	log.Printf("Results will be saved to %s", resultsFile)

	// Setup routes
	app.setupRoutes()

	// Start server
	port := ":8080"
	if envPort := os.Getenv("PORT"); envPort != "" {
		port = ":" + envPort
	}

	log.Printf("Server starting on port %s", port)
	log.Println("Available endpoints:")
	log.Println("  POST /start   - Get randomly shuffled options (excluding yourself)")
	log.Println("  GET  /current - Get current sorting results")
	log.Println("  POST /submit  - Submit sorted options with your name")
	log.Println("  GET  /health  - Health check")

	if err := http.ListenAndServe(port, nil); err != nil {
		log.Fatalf("Server failed to start: %v", err)
	}
}
