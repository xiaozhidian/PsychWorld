import { getDatabase } from './connection';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export function seedDatabase(): void {
  const db = getDatabase();
  
  const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (adminExists) {
    console.log('Admin user already exists, skipping seed');
    return;
  }

  const now = new Date().toISOString();
  
  const adminId = uuidv4();
  const adminPassword = bcrypt.hashSync('admin123456', 10);
  
  db.prepare(`
    INSERT INTO users (id, username, email, password_hash, nickname, role, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(adminId, 'admin', 'admin@psychology.com', adminPassword, '系统管理员', 'admin', 'active', now, now);

  const categories = [
    { id: uuidv4(), name: '古典心理学', description: '古代哲学与心理学思想的萌芽', icon: 'Scroll', sort_order: 1 },
    { id: uuidv4(), name: '现代心理学', description: '科学心理学的建立与发展', icon: 'Brain', sort_order: 2 },
    { id: uuidv4(), name: '应用心理学', description: '心理学在各领域的实际应用', icon: 'Heart', sort_order: 3 },
  ];
  
  const categoryStmt = db.prepare(`
    INSERT INTO book_categories (id, name, description, icon, sort_order, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  categories.forEach(cat => {
    categoryStmt.run(cat.id, cat.name, cat.description, cat.icon, cat.sort_order, now);
  });

  const books = [
    {
      id: uuidv4(),
      title: '论灵魂',
      author: '亚里士多德',
      era: '古希腊',
      category_id: categories[0].id,
      description: '西方心理学史上第一部系统论述心理的著作',
      cover: '📜',
      content: '论灵魂（De Anima）是亚里士多德最重要的著作之一...',
      tags: '古希腊,哲学,灵魂论',
      created_by: adminId,
    },
    {
      id: uuidv4(),
      title: '庄子',
      author: '庄周',
      era: '战国',
      category_id: categories[0].id,
      description: '道家经典，蕴含丰富的心理调节思想',
      cover: '🎋',
      content: '《庄子》是战国时期道家代表人物庄周及其后学所著...',
      tags: '中国古典,道家,心理调节',
      created_by: adminId,
    },
    {
      id: uuidv4(),
      title: '梦的解析',
      author: '西格蒙德·弗洛伊德',
      era: '1900年',
      category_id: categories[1].id,
      description: '精神分析学派的奠基之作',
      cover: '🌙',
      content: '《梦的解析》（Die Traumdeutung）是弗洛伊德最著名的著作...',
      tags: '精神分析,释梦,潜意识',
      created_by: adminId,
    },
    {
      id: uuidv4(),
      title: '心理学原理',
      author: '威廉·詹姆斯',
      era: '1890年',
      category_id: categories[1].id,
      description: '美国心理学之父的代表作',
      cover: '🧠',
      content: '《心理学原理》（The Principles of Psychology）是威廉·詹姆斯的代表作...',
      tags: '机能主义,意识流,习惯',
      created_by: adminId,
    },
  ];
  
  const bookStmt = db.prepare(`
    INSERT INTO books (id, title, author, era, category_id, description, cover, content, tags, status, created_at, updated_at, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?)
  `);
  
  books.forEach(book => {
    bookStmt.run(book.id, book.title, book.author, book.era, book.category_id, 
      book.description, book.cover, book.content, book.tags, now, now, book.created_by);
  });

  const demoUserId = uuidv4();
  const demoPassword = bcrypt.hashSync('demo123456', 10);
  
  db.prepare(`
    INSERT INTO users (id, username, email, password_hash, nickname, role, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(demoUserId, 'demo', 'demo@example.com', demoPassword, '演示用户', 'user', 'active', now, now);

  const topics = [
    {
      id: uuidv4(),
      title: 'AI时代的人类心理：机遇与挑战',
      author_id: demoUserId,
      summary: '探讨人工智能快速发展对人类心理健康、认知模式和人际关系的深远影响',
      content: '随着ChatGPT等大语言模型的爆发式发展，人工智能正在以前所未有的速度改变着我们的生活...',
      tags: 'AI,科技心理,未来趋势',
    },
    {
      id: uuidv4(),
      title: '互联网时代的儿童心理教育',
      author_id: demoUserId,
      summary: '分析互联网和电子设备对儿童心理发展的影响，探讨健康的数字育儿方式',
      content: '在数字时代成长起来的孩子，被称为"数字原住民"...',
      tags: '儿童教育,互联网,数字育儿',
    },
  ];
  
  const topicStmt = db.prepare(`
    INSERT INTO topics (id, title, author_id, summary, content, tags, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?)
  `);
  
  topics.forEach(topic => {
    topicStmt.run(topic.id, topic.title, topic.author_id, topic.summary, topic.content, topic.tags, now, now);
  });

  db.prepare(`
    INSERT INTO system_settings (id, key, value, description, updated_at)
    VALUES 
      (?, 'site_name', '心理学天地', '网站名称', ?),
      (?, 'site_description', '探索心灵的世界', '网站描述', ?),
      (?, 'topics_enabled', 'true', '是否开启话题讨论功能', ?),
      (?, 'registration_enabled', 'true', '是否开启用户注册', ?),
      (?, 'comments_enabled', 'true', '是否开启评论功能', ?)
  `).run(uuidv4(), now, uuidv4(), now, uuidv4(), now, uuidv4(), now, uuidv4(), now);

  console.log('Database seeded successfully');
}

if (require.main === module) {
  seedDatabase();
}
