# Sert l'app (fichiers statiques) avec nginx sur le port 8099.
# Utilisé tel quel par l'add-on Home Assistant (ingress) et pour Docker sur une autre machine.
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY app/ /usr/share/nginx/html/
EXPOSE 8099
