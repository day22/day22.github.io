# Scenes in 3D: direction

The owner's brief, 2026-12-28. The illustrated versions are kept as the git tag
`scenes-illustrated-v1`, and their code stays in `src/scenes`.

- Rebuild the scenes in real 3D, thinking like a professional animator.
- Simplify freely. Only the core idea of each scene has to stay. In the Chapman
  scene, for example, the crowd can go and the building can carry it.
- Keep the same impression, mood and end goal as the illustrated versions.
- Simple and atmospheric, with a limited scope. Show off lighting and rendering
  people don't expect from a browser, and keep it artful.
- **The fluid motion of the birds is critical in Haystack Rock and the swifts.
  Do not compromise there.**
- Stretch goal: visitors can spin a scene around, like a model in a small CAD
  app on their phone.

Order: Haystack Rock first, to settle the look, then Chapman, downtown and the
Arboretum.

How it is built: `src/scenes3d/shared/stage.js` runs a scene. It draws a shadow
map from the sun, a mirrored view for the water, the scene itself in HDR, light
shafts through the mist, then bloom and color. Each scene supplies its sky, its
models and its flock.
