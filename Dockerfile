FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

ENV NEXT_DISABLE_ESLINT=1
RUN npm install --save-dev typescript @types/node
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
