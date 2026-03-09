FROM node:20-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci
RUN npx playwright install --with-deps chromium

COPY . .

ENV NEXT_DISABLE_ESLINT=1
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
