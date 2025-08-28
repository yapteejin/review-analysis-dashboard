FROM node:18-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install && npm cache clean --force

COPY . .

RUN mkdir -p uploads

EXPOSE 3000

CMD ["npm", "start"]