# Purificateurs Alen

Pilotez et surveillez vos purificateurs d'air Alen depuis Gladys, via le cloud.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Alen** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Les purificateurs Alen sont des appareils Tuya, joints via le cloud Tuya :

1. Créez un projet gratuit sur la [plateforme Tuya IoT](https://iot.tuya.com) et liez-y votre compte de l'application Alen.
2. Dans l'onglet **Configuration** de l'intégration, saisissez l'**Access ID** et l'**Access Secret** du projet, choisissez son **centre de données** et listez les **identifiants des appareils** de vos purificateurs (séparés par des virgules).
3. Enregistrez, puis cliquez sur **Tester la connexion**.

Facultatif : l'intervalle de rafraîchissement (une minute minimum) et le seuil de PM2.5 du déclencheur « Qualité de l'air dégradée ».

## Utilisation

Chaque identifiant devient un purificateur dans Gladys, avec son **alimentation**, sa **vitesse du ventilateur** (basse, moyenne, haute), son **PM2.5** et son **verrouillage enfant**. Ajoutez-les à vos tableaux de bord depuis l'onglet Découverte.

## Scènes et tableaux de bord

- **Déclencheurs** : _Qualité de l'air dégradée_ (le PM2.5 a dépassé votre seuil) et _Purificateur injoignable_.
- **Actions** : _Régler un purificateur_ (alimentation, vitesse) et _Actualiser les purificateurs_.
- **Widget** : _Purificateurs Alen_ affiche le PM2.5, l'alimentation et la connexion de chaque purificateur, avec un bouton d'actualisation.

## Limites

Les codes de données suivent le standard Tuya des purificateurs d'air (`switch`, `speed`, `pm25`, `child_lock`). Un modèle qui utilise d'autres codes peut afficher des valeurs manquantes. Accès par le cloud uniquement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-alen/issues).
