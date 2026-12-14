import { writeFileSync } from 'node:fs';
// dev-only helper: lets the running page save a rendered frame as public/og.jpg
export default {
  plugins: [{
    name: 'save-og', apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__og', (req, res) => {
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => { writeFileSync('public/og.jpg', Buffer.concat(chunks)); res.end('saved'); });
      });
    },
  }],
};
