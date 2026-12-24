Source de la scène 3D de l'accueil. Après une modification de `scene.js`, régénérer le fichier du site :
depuis `C:/Users/HP/MonProjetIA/AM_DIGITAL_STUDIO/_outils/studio-code`, lancer
`npx --no-install esbuild <ce dossier>/scene.js --bundle --minify --format=iife --target=es2020 --alias:three=./node_modules/three --outfile=<site>/src/assets/js/mur3d.js`
