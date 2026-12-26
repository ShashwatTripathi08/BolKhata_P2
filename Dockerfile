FROM nginx:alpine
COPY index.html styles.css parser.js voice.js data-demo.js reports.js loopsii-motion.js app.js /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
EXPOSE 80
