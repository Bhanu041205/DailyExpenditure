FROM node:24-alpine AS build
WORKDIR /app
RUN npm install --global npm@10
COPY package*.json ./
RUN npm install --legacy-peer-deps
COPY . .
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM node:24-alpine AS runtime
WORKDIR /app
RUN npm install --global npm@10 && npm install --global serve
COPY --from=build /app/dist ./dist
EXPOSE 5173
CMD ["serve","-s","dist","-l","5173"]
