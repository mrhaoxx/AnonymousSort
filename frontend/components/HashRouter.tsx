'use client';

import { useEffect, useState } from 'react';

export function useHashRouter() {
  const [currentHash, setCurrentHash] = useState('');

  useEffect(() => {
    const updateHash = () => {
      setCurrentHash(window.location.hash.slice(1) || '');
    };

    updateHash();
    window.addEventListener('hashchange', updateHash);
    return () => window.removeEventListener('hashchange', updateHash);
  }, []);

  const navigate = (hash: string) => {
    window.location.hash = hash;
  };

  return { currentHash, navigate };
}

export function navigateToHash(hash: string) {
  window.location.hash = hash;
}
