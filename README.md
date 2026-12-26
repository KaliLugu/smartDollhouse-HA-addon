# Maison connectée — dépôt d'add-on Home Assistant

Maquette 3D de la maison reliée à Home Assistant, en add-on : elle s'ouvre dans la barre latérale
et utilise ta session Home Assistant (aussi dans l'app mobile).

## Installer (Home Assistant OS)

1. Paramètres › Modules complémentaires › Boutique des modules complémentaires.
2. Menu ⋮ en haut à droite › Dépôts › ajoute l'adresse de ce dépôt GitHub.
3. Ouvre « Maison connectée » dans la boutique › Installer › Démarrer.
4. Active « Afficher dans la barre latérale ».

## Ou sur une autre machine (Docker)

```sh
docker compose up -d --build
```

Puis ouvre `http://IP-DE-LA-MACHINE:8080`. Comme l'app n'est plus servie par Home Assistant,
il faut l'autoriser dans `configuration.yaml` (add-on File editor) puis redémarrer Home Assistant :

```yaml
http:
  cors_allowed_origins:
    - http://IP-DE-LA-MACHINE:8080
```

## Mettre à jour

Lance `./sync.sh` (recopie `../app`), augmente `version` dans `smartdollhouse/config.yaml`, puis pousse sur GitHub :
Home Assistant proposera la mise à jour.
