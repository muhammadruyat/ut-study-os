import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// Script "build" di package.json memanggil `opennextjs-cloudflare build`,
// jadi perintah build Next.js harus ditentukan eksplisit agar tidak rekursif.
export default {
  ...defineCloudflareConfig(),
  buildCommand: 'npx next build',
};
