FROM node:20-alpine

WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package*.json ./

# Install dependencies and rebuild native modules
RUN npm install
RUN npm rebuild bcrypt --build-from-source

# Copy source code
COPY . .

# Expose port
EXPOSE 5000

# Start in development mode
CMD ["npm", "run", "dev"]
