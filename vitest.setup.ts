import '@testing-library/jest-dom/vitest';

process.env.MAX_SEARCH_LENGTH_CHARS = '1000';
process.env.NEXT_PUBLIC_MAPBOX_TOKEN = 'test-mapbox-token';
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://supabase.test';
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'test-supabase-key';
