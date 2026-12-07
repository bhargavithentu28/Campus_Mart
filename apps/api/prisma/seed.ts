import { PrismaClient, UserRole, TransactionType, ProductStatus, ProductCondition } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Prisma database seeding...');

  // 1. Seed Colleges
  const coep = await prisma.college.upsert({
    where: { code: 'COEP' },
    update: {},
    create: {
      name: 'College of Engineering Pune (COEP)',
      code: 'COEP',
      domains: ['coep.ac.in', 'student.coep.ac.in'],
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India'
    }
  });

  const viit = await prisma.college.upsert({
    where: { code: 'VIIT' },
    update: {},
    create: {
      name: "Vignan's Institute of Information Technology (VIIT)",
      code: 'VIIT',
      domains: ['vignaniit.edu.in', 'student.vignaniit.edu.in'],
      city: 'Visakhapatnam',
      state: 'Andhra Pradesh',
      country: 'India'
    }
  });

  const iitb = await prisma.college.upsert({
    where: { code: 'IITB' },
    update: {},
    create: {
      name: 'Indian Institute of Technology Bombay (IITB)',
      code: 'IITB',
      domains: ['iitb.ac.in', 'student.iitb.ac.in'],
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India'
    }
  });

  // 2. Seed Departments
  const cseDept = await prisma.department.upsert({
    where: { collegeId_code: { collegeId: coep.id, code: 'CSE' } },
    update: {},
    create: {
      collegeId: coep.id,
      name: 'Computer Engineering & IT',
      code: 'CSE'
    }
  });

  const eceDept = await prisma.department.upsert({
    where: { collegeId_code: { collegeId: coep.id, code: 'ECE' } },
    update: {},
    create: {
      collegeId: coep.id,
      name: 'Electronics & Telecommunication',
      code: 'ECE'
    }
  });

  const mechDept = await prisma.department.upsert({
    where: { collegeId_code: { collegeId: coep.id, code: 'MECH' } },
    update: {},
    create: {
      collegeId: coep.id,
      name: 'Mechanical Engineering',
      code: 'MECH'
    }
  });

  // 3. Seed Categories
  const categories = [
    { name: 'Cycles', slug: 'cycles', icon: 'Bike', description: 'Campus bicycles and accessories' },
    { name: 'Electronics', slug: 'electronics', icon: 'Laptop', description: 'Gadgets, iPads, monitors & chargers' },
    { name: 'Books', slug: 'books', icon: 'BookOpen', description: 'Academic textbooks and competitive manuals' },
    { name: 'Furniture', slug: 'furniture', icon: 'Armchair', description: 'Study desks, chairs & hostel furniture' },
    { name: 'Lab Equipment', slug: 'lab-equipment', icon: 'FlaskConical', description: 'Drawing boards, lab manuals & kits' },
    { name: 'Notes & Study Material', slug: 'notes', icon: 'FileText', description: 'Handwritten notes & lecture prints' },
    { name: 'Hostel Essentials', slug: 'hostel-essentials', icon: 'Home', description: 'Bucket sets, kettles & room decor' }
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat
    });
  }

  // 4. Seed Users
  const studentRohan = await prisma.user.upsert({
    where: { email: 'rohan.sharma2023@coep.ac.in' },
    update: {},
    create: {
      email: 'rohan.sharma2023@coep.ac.in',
      name: 'Rohan Sharma',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
      role: UserRole.STUDENT,
      collegeId: coep.id,
      departmentId: cseDept.id,
      year: 3,
      branch: 'B.Tech Software',
      badges: ['Verified Student', 'Top Rated Seller', 'Cycle Owner'],
      isVerified: true,
      isAdmin: false
    }
  });

  const studentPriya = await prisma.user.upsert({
    where: { email: 'priya.patel2024@coep.ac.in' },
    update: {},
    create: {
      email: 'priya.patel2024@coep.ac.in',
      name: 'Priya Patel',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      role: UserRole.STUDENT,
      collegeId: coep.id,
      departmentId: eceDept.id,
      year: 2,
      branch: 'B.Tech VLSI',
      badges: ['Verified Student', 'Helper'],
      isVerified: true,
      isAdmin: false
    }
  });

  const studentAmit = await prisma.user.upsert({
    where: { email: 'amit.verma2022@coep.ac.in' },
    update: {},
    create: {
      email: 'amit.verma2022@coep.ac.in',
      name: 'Amit Verma',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      role: UserRole.STUDENT,
      collegeId: coep.id,
      departmentId: mechDept.id,
      year: 4,
      branch: 'B.Tech Mechanical',
      badges: ['Verified Student', 'Senior Alum'],
      isVerified: true,
      isAdmin: false
    }
  });

  // 5. Seed 22 Cycles (At least 20 items in 'Cycles' category)
  const cycleListings = [
    {
      title: 'Hero Sprint 21-Speed Gear Bicycle',
      description: 'Single-hand used mountain bike with front suspension, dual disc brakes, mudguards and gel seat cover. Perfect for daily hostel commuting across campus slopes.',
      price: 4500,
      rentalPrice: 500,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Hostel Block 4 Quad',
      images: ['https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800']
    },
    {
      title: 'Firefox Target 27.5T Alloy Wheel MTB',
      description: 'Shimano Tourney 21-gear setup, lightweight aluminum alloy frame. Purchased last semester, selling due to graduating.',
      price: 7800,
      rentalPrice: 800,
      condition: ProductCondition.LIKE_NEW,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Mess Hall Parking',
      images: ['https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=800']
    },
    {
      title: 'Decathlon Rockrider ST100 Mountain Bike',
      description: 'Sturdy black Decathlon cycle with smooth gear shifts and heavy-duty tires. Includes combination lock, bell and bottle holder.',
      price: 6200,
      rentalPrice: 600,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.RENT,
      pickupLocation: 'Main Gate Security Post',
      images: ['https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=800']
    },
    {
      title: 'Trek Marlin 5 High-Performance Trail Cycle',
      description: 'Premium Trek hydraulic disc brake bicycle. Ideal for long city rides and fast campus travel. Mint condition.',
      price: 18500,
      rentalPrice: 1500,
      condition: ProductCondition.LIKE_NEW,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Central Library Stand',
      images: ['https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=800']
    },
    {
      title: 'Montra Trance Pro Hybrid Bicycle',
      description: 'Fast 700c wheel hybrid bicycle for road and campus. 21 Shimano gears, lightweight fork, highly maintained.',
      price: 9200,
      rentalPrice: 900,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Mech Department Parking',
      images: ['https://images.unsplash.com/photo-1511994298241-608e28f14fde?w=800']
    },
    {
      title: 'Btwin Riverside 120 Hybrid Cycle',
      description: 'Ergonomic saddle, 8-speed micro-shift indexing, rust-free alloy rims. Serviced 2 weeks ago at Decathlon store.',
      price: 5400,
      rentalPrice: 550,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Hostel 2 Cycle Bay',
      images: ['https://images.unsplash.com/photo-1501147830916-ce44a63798d6?w=800']
    },
    {
      title: 'Hercules Roadeo Turn 26T Disc Brake',
      description: 'Matte neon finish, sturdy steel frame, dual suspension. Strong hold on wet monsoon campus roads.',
      price: 3900,
      rentalPrice: 400,
      condition: ProductCondition.FAIR,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Boat Club Road',
      images: ['https://images.unsplash.com/photo-1559348349-86f1f65817fe?w=800']
    },
    {
      title: 'Schnell Holts 2.0 Hardtail MTB',
      description: 'Quick-release wheels, double wall alloy rims, 21 speeds. Selling along with helmet and cable lock.',
      price: 7000,
      rentalPrice: 700,
      condition: ProductCondition.LIKE_NEW,
      transactionType: TransactionType.SELL,
      pickupLocation: 'CSE Dept Porch',
      images: ['https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800']
    },
    {
      title: 'Giant ATX 830 Sport Cycle',
      description: 'High-end Giant frame with SR Suntour suspension fork. Smooth shifting and powerful disc stopping power.',
      price: 14500,
      rentalPrice: 1200,
      condition: ProductCondition.LIKE_NEW,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Sports Complex Gate',
      images: ['https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=800']
    },
    {
      title: 'Polygon Premier 4 Mountain Bicycle',
      description: 'Shimano Acera group-set, 2x9 drivetrain, internal cable routing. Smooth riding dynamics.',
      price: 16000,
      rentalPrice: 1400,
      condition: ProductCondition.LIKE_NEW,
      transactionType: TransactionType.RENT,
      pickupLocation: 'PG Hostel Gate',
      images: ['https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800']
    },
    {
      title: 'Leader Scout 26T Single Speed Cycle',
      description: 'Simple, low-maintenance single speed cycle. Ideal for students who want a hassle-free daily ride.',
      price: 2500,
      rentalPrice: 300,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Civil Engineering Block',
      images: ['https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=800']
    },
    {
      title: 'Urban Terrain UT1000 Steel MTB',
      description: '21 gear system, double disc brakes, pan-India warranty transferable. Free digital speedometer attached.',
      price: 4800,
      rentalPrice: 450,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      pickupLocation: 'North Campus Gate',
      images: ['https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=800']
    },
    {
      title: 'BSA SLR Vintage Single-Speed Road Bicycle',
      description: 'Classic lightweight thin tires, high handlebar posture. Well oiled and maintained vintage roadster.',
      price: 2200,
      rentalPrice: 250,
      condition: ProductCondition.FAIR,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Old Hostel Canteen',
      images: ['https://images.unsplash.com/photo-1511994298241-608e28f14fde?w=800']
    },
    {
      title: 'Mach City iBike Single Speed 700c',
      description: 'Urban city bike with lightweight rigid steel frame and foam handles. Swift ride across campus roads.',
      price: 3600,
      rentalPrice: 350,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Workshop Building',
      images: ['https://images.unsplash.com/photo-1501147830916-ce44a63798d6?w=800']
    },
    {
      title: 'Cosmic Trakker 24T Junior/Adult Cycle',
      description: 'Bright red frame, broad dirt tires for rough terrain around ground and riverbank trails.',
      price: 3200,
      rentalPrice: 300,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Gymkhana Grounds',
      images: ['https://images.unsplash.com/photo-1559348349-86f1f65817fe?w=800']
    },
    {
      title: 'Triad E1 Electric Pedelec Bicycle',
      description: 'Rechargeable electric bicycle with 30km range per charge! LED display, horn and throttle control included.',
      price: 21000,
      rentalPrice: 2000,
      condition: ProductCondition.LIKE_NEW,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Innovation Lab Porch',
      images: ['https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800']
    },
    {
      title: 'Tata Stryder 26T Speed Bike',
      description: 'Heavy duty steel chassis, front rigid fork, comfort foam saddle. Reliable campus companion.',
      price: 3100,
      rentalPrice: 320,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Girls Hostel 1 Security',
      images: ['https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800']
    },
    {
      title: 'Gang X-100 Dual Disc Brake Bicycle',
      description: 'Striking orange metallic paint, quick shifting thumb shifters, broad rubber grip tires.',
      price: 4300,
      rentalPrice: 400,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      pickupLocation: 'E&TC Department',
      images: ['https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=800']
    },
    {
      title: 'Firefox Rapide 700C Flatbar Roadster',
      description: 'Speedy commuter cycle with narrow tires for quick morning class sprints. Aluminum V-brakes.',
      price: 8500,
      rentalPrice: 850,
      condition: ProductCondition.LIKE_NEW,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Main Auditorium',
      images: ['https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=800']
    },
    {
      title: 'Suncross 29T Big-Wheel Trail MTB',
      description: 'Extra large 29-inch wheels overcome all potholes effortlessly. Lockout suspension fork.',
      price: 9900,
      rentalPrice: 950,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      pickupLocation: 'South Gate Cycle Park',
      images: ['https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=800']
    },
    {
      title: 'Avon Bicycles 26T Gearless City Bike',
      description: 'Low-maintenance, sturdy metal carrier at back for carrying college bag or groceries.',
      price: 2800,
      rentalPrice: 280,
      condition: ProductCondition.FAIR,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Hostel 3 Mess',
      images: ['https://images.unsplash.com/photo-1511994298241-608e28f14fde?w=800']
    },
    {
      title: 'Hero Jet Classic Vintage Roadster',
      description: 'Full chain cover, traditional rod brakes, comfortable spring seat. Extremely durable.',
      price: 2000,
      rentalPrice: 200,
      condition: ProductCondition.FAIR,
      transactionType: TransactionType.SELL,
      pickupLocation: 'Old Metallurgy Dept',
      images: ['https://images.unsplash.com/photo-1501147830916-ce44a63798d6?w=800']
    }
  ];

  // Insert Cycles
  for (let i = 0; i < cycleListings.length; i++) {
    const item = cycleListings[i];
    const seller = i % 2 === 0 ? studentRohan : (i % 3 === 0 ? studentPriya : studentAmit);
    
    await prisma.product.create({
      data: {
        title: item.title,
        description: item.description,
        price: item.price,
        rentalPrice: item.rentalPrice,
        condition: item.condition,
        categorySlug: 'cycles',
        sellerId: seller.id,
        collegeId: coep.id,
        departmentId: seller.departmentId,
        pickupLocation: item.pickupLocation,
        pickupTime: '5:00 PM - 8:00 PM Daily',
        isNegotiable: i % 2 === 0,
        transactionType: item.transactionType,
        status: ProductStatus.ACTIVE,
        viewsCount: 15 + i * 4,
        likesCount: 3 + i,
        tags: ['cycle', 'campus-ride', 'transport'],
        images: {
          create: [
            { url: item.images[0], isPrimary: true }
          ]
        }
      }
    });
  }

  // 6. Seed Electronics
  const electronicListings = [
    {
      title: 'Apple MacBook Air M1 (8GB / 256GB SSD) - Space Grey',
      description: 'Battery health 91%, comes with original 30W USB-C charger and box. Pristine condition with screen guard applied since day 1.',
      price: 52000,
      condition: ProductCondition.LIKE_NEW,
      transactionType: TransactionType.SELL,
      images: ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800']
    },
    {
      title: 'iPad Air 5th Gen M1 (64GB Wi-Fi) + Apple Pencil 2',
      description: 'Used for taking class notes and PDF reading. Includes magnetic folio cover and Apple Pencil 2nd Generation.',
      price: 39000,
      condition: ProductCondition.LIKE_NEW,
      transactionType: TransactionType.SELL,
      images: ['https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=800']
    },
    {
      title: 'Dell 24-inch FHD IPS Monitor (1080p, 75Hz)',
      description: 'HDMI & VGA input. Great for coding and setup with laptop. Zero dead pixels.',
      price: 6500,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      images: ['https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800']
    },
    {
      title: 'Logitech MX Master 3S Wireless Mouse',
      description: 'Quiet click version, ultra-fast magspeed scrolling. Connects via Bluetooth or Bolt receiver.',
      price: 4800,
      condition: ProductCondition.LIKE_NEW,
      transactionType: TransactionType.SELL,
      images: ['https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=800']
    }
  ];

  for (const item of electronicListings) {
    await prisma.product.create({
      data: {
        title: item.title,
        description: item.description,
        price: item.price,
        condition: item.condition,
        categorySlug: 'electronics',
        sellerId: studentPriya.id,
        collegeId: coep.id,
        departmentId: eceDept.id,
        pickupLocation: 'ECE Lab Complex',
        isNegotiable: true,
        transactionType: item.transactionType,
        status: ProductStatus.ACTIVE,
        viewsCount: 45,
        likesCount: 12,
        tags: ['electronics', 'gadgets', 'tech'],
        images: {
          create: [{ url: item.images[0], isPrimary: true }]
        }
      }
    });
  }

  // 7. Seed Books
  const bookListings = [
    {
      title: 'Introduction to Algorithms (CLRS) - 3rd Edition',
      description: 'Standard textbook for Computer Science DSA course. Clean pages, no highlights.',
      price: 650,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      images: ['https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800']
    },
    {
      title: 'Higher Engineering Mathematics - B.S. Grewal (44th Ed)',
      description: 'Must-have math book for M1, M2, and M3 semester exams. Includes solved question papers.',
      price: 400,
      condition: ProductCondition.GOOD,
      transactionType: TransactionType.SELL,
      images: ['https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800']
    }
  ];

  for (const item of bookListings) {
    await prisma.product.create({
      data: {
        title: item.title,
        description: item.description,
        price: item.price,
        condition: item.condition,
        categorySlug: 'books',
        sellerId: studentRohan.id,
        collegeId: coep.id,
        departmentId: cseDept.id,
        pickupLocation: 'Library Courtyard',
        isNegotiable: false,
        transactionType: item.transactionType,
        status: ProductStatus.ACTIVE,
        viewsCount: 30,
        likesCount: 8,
        tags: ['books', 'academics', 'textbook'],
        images: {
          create: [{ url: item.images[0], isPrimary: true }]
        }
      }
    });
  }

  console.log('✅ Prisma database seeding completed successfully with 22+ items in Cycles!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
