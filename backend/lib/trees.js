export const TREES = [
  {
    id: "classic",
    name: "Classic",
    modelUrl: "/2.5k_followers_christmas_special.glb",
    preview:
      "https://media.sketchfab.com/models/1fd1cdc4c2d94ecfa8d80a25f1818e8c/thumbnails/d46c25cc21104305bca79366ce018798/50512fc5d81b4ffca08d023a074a2f1d.jpeg",
    anchorRange: [0.18, 0.85],
    height: 3.95,
    minDistance: 0.18,
    rotationLimit: 25,
    license: "CC BY 4.0",
    credit:
      '"2.5k Followers Christmas Special" by Mateusz Woliński (jeandiz), Sketchfab. CC BY 4.0.',
    creator: "Mateusz Woliński (jeandiz)",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    source:
      "https://sketchfab.com/3d-models/25k-followers-christmas-special-1fd1cdc4c2d94ecfa8d80a25f1818e8c",
    available: true,
  },
  {
    id: "festive",
    name: "Festive Pine",
    modelUrl: "/models/christmas-tree-rh.glb",
    preview:
      "https://media.sketchfab.com/models/7529dc05f04847b798f2ee89bc4dd5ca/thumbnails/2c6680f5454b48708c2f42c9bb742d6d/31a8943d87a341e08e9dffce2f344c41.jpeg",
    anchorRange: [0.18, 0.85],
    height: 3.95,
    minDistance: 0.18,
    rotationLimit: 25,
    license: "CC BY 4.0",
    credit:
      '"Christmas Tree 2" by rhcreations, Sketchfab. CC BY 4.0. Cleaned, normalized, and converted to GLB by AiZity.',
    creator: "rhcreations",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    source:
      "https://sketchfab.com/3d-models/christmas-tree-2-7529dc05f04847b798f2ee89bc4dd5ca",
    available: true,
  },
  {
    id: "colored",
    name: "Colored Christmas Tree",
    modelUrl: "/xmas_tree_colored.glb",
    preview: null,
    anchorRange: [0.18, 0.85],
    height: 3.95,
    minDistance: 0.18,
    rotationLimit: 25,
    license: null,
    credit: null,
    creator: null,
    licenseUrl: null,
    source: null,
    available: true,
  },
  {
    id: "modern",
    name: "Modern",
    modelUrl: null,
    preview: null,
    anchorRange: [0.18, 0.85],
    height: 3.95,
    minDistance: 0.18,
    rotationLimit: 25,
    license: null,
    credit: null,
    creator: null,
    licenseUrl: null,
    source: null,
    available: false,
    unavailableReason:
      "A licensed, production-ready model and preview have not been added yet.",
  },
];

export const getTreeById = (id) => TREES.find((tree) => tree.id === id);
export const getAvailableTreeById = (id) =>
  TREES.find((tree) => tree.id === id && tree.available);
