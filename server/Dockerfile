FROM node:20-alpine

# Directorio de trabajo dentro del contenedor
WORKDIR /app

COPY package*.json ./

RUN npm install

# Copiamos el resto del código
COPY . .

# Exponemos el puerto (el mismo que uses, ej. 3000)
EXPOSE 3000

# Comando para arrancar el servidor
CMD ["npm", "start"]