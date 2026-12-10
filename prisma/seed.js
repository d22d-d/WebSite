const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🧹 Initialisation de la base de données avec démo testable...');

  // 1. Paramètres de la plateforme
  await prisma.platformSetting.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      commissionPercent: 15,
      minPayoutXaf: 5000,
      minPriceXaf: 500,
      holdDays: 7,
    },
  });

  // 2. Catégories officielles
  const categoriesData = [
    { name: 'Développement & Tech', slug: 'dev-tech', icon: 'Code', description: 'Programmation web, mobile, DevOps et intelligence artificielle.' },
    { name: 'Design & Graphisme', slug: 'design-graphisme', icon: 'Palette', description: 'UI/UX Design, Photoshop, Blender et motion design.' },
    { name: 'Business & Entrepreneuriat', slug: 'business-entrepreneuriat', icon: 'Briefcase', description: 'E-commerce, stratégie de vente, marketing digital et finance.' },
    { name: 'Cinéma & Vidéographie', slug: 'cinema-videographie', icon: 'Video', description: 'Cadrage, éclairage, montage Premiere Pro, DaVinci Resolve.' },
    { name: 'Musique & Audio', slug: 'musique-audio', icon: 'Music', description: 'Beatmaking, mixage vocal, mastering audio et instruments.' },
    { name: 'Langues & Éducation', slug: 'langues-education', icon: 'BookOpen', description: 'Anglais professionnel, préparation concours et formations scolaires.' },
  ];

  for (const cat of categoriesData) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
  }

  // 3. Compte Super-Administrateur
  const adminPasswordHash = await bcrypt.hash('Admin1234!', 10);
  await prisma.user.upsert({
    where: { email: 'admin@videomarket.cm' },
    update: {
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    create: {
      email: 'admin@videomarket.cm',
      passwordHash: adminPasswordHash,
      displayName: 'Administrateur VidéoMarket',
      role: 'ADMIN',
      status: 'ACTIVE',
      wallet: {
        create: { availableXaf: 0, pendingXaf: 0 },
      },
    },
  });

  // 4. Compte Créateur / Formateur (pour vendre des formations)
  const creatorPasswordHash = await bcrypt.hash('Createur1234!', 10);
  const creator = await prisma.user.upsert({
    where: { email: 'createur@videomarket.cm' },
    update: {
      role: 'USER',
      status: 'ACTIVE',
    },
    create: {
      email: 'createur@videomarket.cm',
      passwordHash: creatorPasswordHash,
      displayName: 'Fabrice Développeur Web',
      role: 'USER',
      status: 'ACTIVE',
      payoutPhone: '+237670000000',
      payoutOperator: 'MTN',
      wallet: {
        create: { availableXaf: 0, pendingXaf: 0 },
      },
    },
  });

  // 5. Compte Acheteur (pour tester les paiements en direct)
  const buyerPasswordHash = await bcrypt.hash('Acheteur1234!', 10);
  await prisma.user.upsert({
    where: { email: 'acheteur@videomarket.cm' },
    update: {
      role: 'USER',
      status: 'ACTIVE',
    },
    create: {
      email: 'acheteur@videomarket.cm',
      passwordHash: buyerPasswordHash,
      displayName: 'Jean Acheteur Test',
      role: 'USER',
      status: 'ACTIVE',
      wallet: {
        create: { availableXaf: 0, pendingXaf: 0 },
      },
    },
  });

  // 6. Une vidéo de formation publiée (pour tester l'achat à 500 XAF)
  const devCat = await prisma.category.findUnique({ where: { slug: 'dev-tech' } });
  if (devCat) {
    const existingVideo = await prisma.video.findFirst({
      where: { sellerId: creator.id, title: 'Masterclass Next.js & Mobile Money pour l\'Afrique' },
    });

    if (!existingVideo) {
      await prisma.video.create({
        data: {
          sellerId: creator.id,
          categoryId: devCat.id,
          title: 'Masterclass Next.js & Mobile Money pour l\'Afrique',
          description: 'Découvrez comment créer une application web complète, intégrer le streaming vidéo adaptatif HLS et monétiser via MTN MoMo et Orange Money au Cameroun avec l\'API Notch Pay.',
          priceXaf: 500,
          durationSeconds: 3600,
          language: 'fr',
          status: 'PUBLISHED',
          thumbnailUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800',
          previewHlsPrefix: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
          tags: JSON.stringify(['nextjs', 'notchpay', 'momo', 'formation']),
          publishedAt: new Date(),
        },
      });
    }
  }

  console.log('✅ Configuration prête pour tester les paiements !');
}

main()
  .catch((e) => {
    console.error('❌ Erreur lors du seed :', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
