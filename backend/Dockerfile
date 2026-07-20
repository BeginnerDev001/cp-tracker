# ==========================================
# Stage 1: Build Stage
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

# Copy dependency configuration files
COPY package*.json ./
COPY prisma ./prisma/

# Install all dependencies (including devDependencies for TypeScript building)
RUN npm ci

# Copy TypeScript configs and code
COPY tsconfig.json ./
COPY src ./src/

# Generate Prisma Client (builds the TypeScript types inside node_modules)
RUN npx prisma generate

# Compile TypeScript to JavaScript in /dist
RUN npm run build

# Prune devDependencies to keep the runner image small and secure
RUN npm prune --production

# ==========================================
# Stage 2: Runtime Stage
# ==========================================
FROM node:20-alpine AS runner

WORKDIR /usr/src/app

# Set NODE_ENV to production
ENV NODE_ENV=production
ENV PORT=5000

# Create log directory with correct permission
RUN mkdir logs && chown -R node:node logs

# Copy package configurations and production node_modules from builder
COPY --chown=node:node package*.json ./
COPY --chown=node:node --from=builder /usr/src/app/node_modules ./node_modules
COPY --chown=node:node --from=builder /usr/src/app/dist ./dist
COPY --chown=node:node --from=builder /usr/src/app/prisma ./prisma

# Use the non-privileged 'node' user for security compliance (avoid root user execution)
USER node

# Expose port
EXPOSE 5000

# Start server
CMD ["node", "dist/index.js"]
