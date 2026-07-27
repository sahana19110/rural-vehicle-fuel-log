# Multi-Stage Dockerfile for Rural Transport Trip and Fuel Log
# Task 3 Requirement: Install dependencies before copying source for optimal Docker layer caching

# Stage 1: Build & Dependency Stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy dependency definition first (layer caching strategy)
COPY package*.json ./

# Install static server or build tools if needed
RUN npm install --only=production || true

# Copy remaining source code after dependency installation
COPY . .

# Stage 2: Minimal Production Web Server Runtime
FROM nginx:alpine AS runner

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy built application & static assets from builder stage
COPY --from=builder /app /usr/share/nginx/html

# Copy entrypoint script for Level 2 Change 1 (Environment variable injection at container startup)
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

# Expose default HTTP port
EXPOSE 80

# Configure entrypoint for Level 2 Change 1 startup env var processing
ENTRYPOINT ["/docker-entrypoint.sh"]

# Run nginx in foreground
CMD ["nginx", "-g", "daemon off;"]

