# Builds the client and packages it in a small web server that runs without root.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Which build this is, for the label in the client's menu. Set by the image workflow; empty for a local build.
ARG BUILD_NUMBER=""
ARG BUILD_COMMIT=""
ARG BUILD_TIME=""
ARG BUILD_BY=""
ARG BUILD_CHANGE=""
ENV BUILD_NUMBER=$BUILD_NUMBER BUILD_COMMIT=$BUILD_COMMIT BUILD_TIME=$BUILD_TIME BUILD_BY=$BUILD_BY BUILD_CHANGE=$BUILD_CHANGE
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/next/
# The front desk app: its own build, served under its own path. Its page is desk.html in the build; the server serves it as the index.
COPY --from=build /app/dist-desk/ /usr/share/nginx/html/desk/
EXPOSE 8080
