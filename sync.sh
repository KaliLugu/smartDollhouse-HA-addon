#!/bin/sh
# Recopie l'app dans l'add-on avant un commit. Pense à augmenter `version` dans smartdollhouse/config.yaml
# pour que Home Assistant propose la mise à jour.
set -e
cd "$(dirname "$0")"
rm -rf smartdollhouse/app
cp -r ../app smartdollhouse/app
rm -f smartdollhouse/app/README.md
echo "App recopiée dans smartdollhouse/app"
