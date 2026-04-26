import { Link } from 'react-router-dom';
import { BookOpen, MessageCircle, Users, Sparkles } from 'lucide-react';

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-primary text-white py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <div className="text-6xl mb-6">🧠</div>
            <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
              探索心灵的世界
            </h1>
            <p className="text-xl text-white/90 mb-8 leading-relaxed">
              从古典哲学到现代科学，从个人成长到社会关怀。<br />
              在这里，我们一起探索心理学的奥秘，分享心灵的智慧。
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/books"
                className="inline-flex items-center justify-center space-x-2 bg-white text-primary px-8 py-3 rounded-xl font-semibold hover:bg-white/90 transition shadow-lg"
              >
                <BookOpen size={20} />
                <span>浏览典籍</span>
              </Link>
              <Link
                to="/topics"
                className="inline-flex items-center justify-center space-x-2 bg-secondary text-white px-8 py-3 rounded-xl font-semibold hover:bg-secondary-light transition shadow-lg"
              >
                <MessageCircle size={20} />
                <span>参与讨论</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-bg-warm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-text-main mb-4">两大核心模块</h2>
            <p className="text-text-muted text-lg">构建完整的心理学学习与交流平台</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Books Module */}
            <Link
              to="/books"
              className="group bg-white rounded-2xl p-8 shadow-md hover:shadow-xl transition-all duration-300 border border-border-light"
            >
              <div className="flex items-start space-x-4">
                <div className="bg-primary/10 p-4 rounded-xl group-hover:bg-primary/20 transition">
                  <BookOpen size={32} className="text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-text-main mb-2 group-hover:text-primary transition">
                    心理学典籍
                  </h3>
                  <p className="text-text-muted leading-relaxed mb-4">
                    汇集古今中外心理学经典著作，从亚里士多德的《论灵魂》到弗洛伊德的《梦的解析》，
                    从庄子的道家心学到现代认知科学，系统梳理心理学发展的历史脉络。
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full">古典心理学</span>
                    <span className="px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full">精神分析</span>
                    <span className="px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full">行为主义</span>
                    <span className="px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full">认知科学</span>
                  </div>
                </div>
              </div>
            </Link>

            {/* Topics Module */}
            <Link
              to="/topics"
              className="group bg-white rounded-2xl p-8 shadow-md hover:shadow-xl transition-all duration-300 border border-border-light"
            >
              <div className="flex items-start space-x-4">
                <div className="bg-secondary/10 p-4 rounded-xl group-hover:bg-secondary/20 transition">
                  <MessageCircle size={32} className="text-secondary" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-text-main mb-2 group-hover:text-secondary transition">
                    话题讨论
                  </h3>
                  <p className="text-text-muted leading-relaxed mb-4">
                    开放的话题讨论平台，支持发表观点、评论互动、共同编辑。
                    探讨AI时代心理、儿童教育、职场压力等热点话题，集思广益，共创价值。
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full">AI与心理</span>
                    <span className="px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full">儿童教育</span>
                    <span className="px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full">职场心理</span>
                    <span className="px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full">正念冥想</span>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-4xl mb-2">📚</div>
              <div className="text-3xl font-bold text-primary mb-1">50+</div>
              <div className="text-text-muted">经典著作</div>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-2">💬</div>
              <div className="text-3xl font-bold text-primary mb-1">200+</div>
              <div className="text-text-muted">热门话题</div>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-2">👥</div>
              <div className="text-3xl font-bold text-primary mb-1">1000+</div>
              <div className="text-text-muted">活跃成员</div>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-2">✨</div>
              <div className="text-3xl font-bold text-primary mb-1">10+</div>
              <div className="text-text-muted">心理学派</div>
            </div>
          </div>
        </div>
      </section>

      {/* Community Section */}
      <section className="py-16 bg-bg-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-text-main mb-4">共同创作，共同成长</h2>
            <p className="text-text-muted text-lg max-w-2xl mx-auto">
              我们相信，知识的最好方式是分享，成长的最好方式是互动。
              在这里，每个人都可以是学习者，也可以是贡献者。
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-sm text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles size={28} className="text-primary" />
              </div>
              <h3 className="font-bold text-text-main mb-2">发表话题</h3>
              <p className="text-text-muted text-sm">
                分享你对心理学问题的思考和见解，开启一场深度对话
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm text-center">
              <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <MessageCircle size={28} className="text-secondary" />
              </div>
              <h3 className="font-bold text-text-main mb-2">评论互动</h3>
              <p className="text-text-muted text-sm">
                对他人的观点进行评论、补充，支持划词评论和段落插入
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users size={28} className="text-primary" />
              </div>
              <h3 className="font-bold text-text-main mb-2">共同编辑</h3>
              <p className="text-text-muted text-sm">
                多人协作完善话题内容，集思广益，共创高质量内容
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
