---
category: fantasy
---
Budget restant, nombre de joueurs et action de l'écran, toujours visibles.

**État :** dans l'app (`src/features/fantasy/components/BudgetBar.tsx`).

Mon équipe, Marché, Transferts et détail d'un pack, sur téléphone et tablette. `rest` : budget restant sur 100 ; `count` : joueurs choisis sur 15. Le budget est en `ink`, jamais en `gold` : ce ne sont pas des pièces. Un seul bouton. À partir de 1280 px, l'app met les mêmes chiffres en haut de la page (`BudgetStrip`, même fichier).
