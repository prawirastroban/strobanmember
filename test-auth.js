// Test script untuk memeriksa logika brokeredPreviewStorage / auth redirect
import { brokeredPreviewStorage } from './src/integrations/supabase/previewAuthStorage.ts';
console.log('Testing previewAuthStorage helper...');
const storage = brokeredPreviewStorage();
console.log('Storage object created:', !!storage);
