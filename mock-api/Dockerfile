FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install
COPY server.js db.json ./
EXPOSE 3001
CMD ["npm", "start"]
