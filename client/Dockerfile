
# ==========================================
# STAGE 1: BUILD REACT APPLICATION
# ==========================================

FROM node:22-alpine AS builder

# Set working directory inside container
WORKDIR /app

# Copy package files first
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy frontend source code
COPY . .

# Receive build-time env vars
ARG VITE_CLERK_PUBLISHABLE_KEY
ARG VITE_BASE_URL

# Make env vars available to Vite during build
ENV VITE_CLERK_PUBLISHABLE_KEY=$VITE_CLERK_PUBLISHABLE_KEY
ENV VITE_BASE_URL=$VITE_BASE_URL

# Build production application
RUN npm run build


# ==========================================
# STAGE 2: SERVE USING NGINX
# ==========================================

FROM nginx:alpine

# Remove default Nginx configuration
RUN rm /etc/nginx/conf.d/default.conf

# Copy our custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy React production files from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose Nginx port
EXPOSE 80

# Start Nginx in foreground
CMD ["nginx", "-g", "daemon off;"]
