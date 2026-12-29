import type { Prisma } from '../generated/prisma/client.js';

export const sampleProducts: Prisma.ProductCreateManyInput[] = [
  {
    name: 'Ceramic Mug',
    description: 'Holds 350 ml. Safe for dishwasher and microwave.',
    imageUrl: '/products/mug.svg',
    priceCents: 1299,
    stock: 40,
  },
  {
    name: 'Notebook',
    description: 'A5 size, 192 dotted pages, lies flat when open.',
    imageUrl: '/products/notebook.svg',
    priceCents: 899,
    stock: 60,
  },
  {
    name: 'Backpack',
    description: '20-litre backpack with a padded laptop pocket.',
    imageUrl: '/products/backpack.svg',
    priceCents: 6499,
    stock: 15,
  },
  {
    name: 'Desk Lamp',
    description: 'LED lamp with three brightness levels.',
    imageUrl: '/products/lamp.svg',
    priceCents: 3999,
    stock: 20,
  },
  {
    name: 'Headphones',
    description: 'Wireless over-ear headphones, 30-hour battery.',
    imageUrl: '/products/headphones.svg',
    priceCents: 8999,
    stock: 10,
  },
  {
    name: 'Water Bottle',
    description: 'Insulated steel bottle, 750 ml.',
    imageUrl: '/products/bottle.svg',
    priceCents: 2499,
    stock: 35,
  },
  {
    name: 'Mechanical Keyboard',
    description: 'Compact keyboard with quiet switches.',
    imageUrl: '/products/keyboard.svg',
    priceCents: 7499,
    stock: 8,
  },
  {
    name: 'Plant Pot',
    description: 'Clay pot with a saucer, 14 cm wide.',
    imageUrl: '/products/plant.svg',
    priceCents: 1599,
    stock: 25,
  },
  {
    name: 'Wool Socks',
    description: 'Warm merino socks, one pair.',
    imageUrl: '/products/socks.svg',
    priceCents: 1150,
    stock: 50,
  },
  {
    name: 'Umbrella',
    description: 'Folding umbrella that survives strong wind.',
    imageUrl: '/products/umbrella.svg',
    priceCents: 1999,
    stock: 5,
  },
  // Low stock on purpose, to try the "last item" and "out of stock" cases.
  {
    name: 'Vintage Camera',
    description: 'Restored film camera. Only one available.',
    imageUrl: '/products/camera.svg',
    priceCents: 14900,
    stock: 1,
  },
  {
    name: 'Wall Clock',
    description: 'Silent wall clock, 30 cm wide.',
    imageUrl: '/products/clock.svg',
    priceCents: 2999,
    stock: 0,
  },
];
