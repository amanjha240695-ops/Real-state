import dotenv from 'dotenv';
dotenv.config();

import ImageKit from 'imagekit';

console.log('--- Checking Loaded Env Variables ---');
console.log('Public Key Exists:', !!process.env.IMAGEKIT_PUBLIC_KEY, 'Length:', process.env.IMAGEKIT_PUBLIC_KEY?.length);
console.log('Private Key Exists:', !!process.env.IMAGEKIT_PRIVATE_KEY, 'Length:', process.env.IMAGEKIT_PRIVATE_KEY?.length);
console.log('URL Endpoint:', process.env.IMAGEKIT_URL_ENDPOINT);

const imagekit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY?.trim(),
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY?.trim(),
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT?.trim(),
});

async function runTest() {
  try {
    console.log('\nAttempting test upload to ImageKit...');
    // Simple 1x1 pixel base64 image
    const dummyBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    
    const res = await imagekit.upload({
      file: dummyBase64,
      fileName: 'test-ping.png',
      folder: 'test'
    });

    console.log('SUCCESS! ImageKit Upload Working!');
    console.log('Uploaded File URL:', res.url);
  } catch (err) {
    console.error('\nUPLOAD FAILED WITH ERROR:');
    console.error('Message:', err.message);
    console.error('Help:', err.help || 'No additional help string');
  }
}

runTest();