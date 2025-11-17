<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { isAuthenticated } = useAuth()
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const latestPosts = ref([])
const popularPosts = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    const [latestRes, popularRes] = await Promise.all([
      fetch(`${API_BASE_URL}/api/posts/latest?page=0&size=3`),
      fetch(`${API_BASE_URL}/api/posts/popular?page=0&size=2`)
    ])
    
    if (latestRes.ok) {
      const latestData = await latestRes.json()
      latestPosts.value = latestData.content.map(post => ({
        id: post.id,
        title: post.title,
        author: post.authorNickname || post.authorName,
        createdAt: post.publishedAt || post.createdAt,
        views: post.views || 0,
        likes: post.likeCount || 0,
        category: post.category || '其他',
        tags: Array.isArray(post.tags) ? post.tags : []
      }))
    }
    
    if (popularRes.ok) {
      const popularData = await popularRes.json()
      popularPosts.value = popularData.content.map(post => ({
        id: post.id,
        title: post.title,
        author: post.authorNickname || post.authorName,
        createdAt: post.publishedAt || post.createdAt,
        views: post.views || 0,
        likes: post.likeCount || 0,
        category: post.category || '其他',
        tags: Array.isArray(post.tags) ? post.tags : []
      }))
    }
  } catch (error) {
    console.error('加载数据失败:', error)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="home">
    <!-- Hero Section -->
    <section class="hero">
      <div class="hero-content">
        <h1 class="hero-title">技术文档分享平台</h1>
        <p class="hero-subtitle">记录技术成长，分享知识经验</p>
        <div class="hero-actions">
          <router-link v-if="!isAuthenticated" to="/login" class="btn-primary">开始使用</router-link>
          <router-link to="/posts" class="btn-secondary">浏览文档</router-link>
        </div>
      </div>
    </section>

    <!-- Latest Posts -->
    <section class="section">
      <div class="section-header">
        <h2>最新文档</h2>
        <router-link to="/posts" class="view-all">查看全部 →</router-link>
      </div>
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else class="post-grid">
        <article
          v-for="post in latestPosts"
          :key="post.id"
          class="post-card"
          @click="router.push(`/posts/${post.id}`)"
        >
          <div class="post-header">
            <div class="post-category">{{ post.category }}</div>
            <div v-if="post.tags && post.tags.length" class="post-tags">
              <span
                v-for="tag in post.tags"
                :key="tag"
                class="post-tag"
              >
                {{ tag }}
              </span>
            </div>
          </div>
          <h3 class="post-title">{{ post.title }}</h3>
          <div class="post-meta">
            <span class="post-author">{{ post.author }}</span>
            <span class="post-date">{{ post.createdAt }}</span>
            <span class="post-views">👁 {{ post.views }}</span>
            <span class="post-likes">❤️ {{ post.likes }}</span>
          </div>
        </article>
      </div>
    </section>

    <!-- Popular Posts -->
    <section class="section">
      <div class="section-header">
        <h2>热门文档</h2>
      </div>
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else class="post-list">
        <article
          v-for="post in popularPosts"
          :key="post.id"
          class="post-item"
          @click="router.push(`/posts/${post.id}`)"
        >
            <div class="post-item-content">
            <div class="post-header">
              <div class="post-category-small">{{ post.category }}</div>
              <div v-if="post.tags && post.tags.length" class="post-tags-small">
                <span
                  v-for="tag in post.tags"
                  :key="tag"
                  class="post-tag-small"
                >
                  {{ tag }}
                </span>
              </div>
            </div>
            <h3 class="post-item-title">{{ post.title }}</h3>
            <div class="post-meta">
              <span class="post-author">{{ post.author }}</span>
              <span class="post-date">{{ post.createdAt }}</span>
              <span class="post-views">👁 {{ post.views }}</span>
              <span class="post-likes">❤️ {{ post.likes }}</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home {
  max-width: 100%;
}

.hero {
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #8b5cf6 100%);
  border-radius: 24px;
  padding: 4rem 2rem;
  text-align: center;
  color: white;
  margin-bottom: 3rem;
}

.hero-content {
  max-width: 600px;
  margin: 0 auto;
}

.hero-title {
  font-size: 3rem;
  font-weight: 700;
  margin-bottom: 1rem;
}

.hero-subtitle {
  font-size: 1.25rem;
  opacity: 0.9;
  margin-bottom: 2rem;
}

.hero-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
}

.btn-primary,
.btn-secondary {
  padding: 0.75rem 2rem;
  border-radius: 12px;
  text-decoration: none;
  font-weight: 600;
  transition: transform 0.2s ease;
}

.btn-primary {
  background: white;
  color: #6366f1;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: 2px solid white;
}

.btn-primary:hover,
.btn-secondary:hover {
  transform: translateY(-2px);
}

.section {
  margin-bottom: 4rem;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.section-header h2 {
  font-size: 1.75rem;
  font-weight: 700;
  color: #1f2937;
}

.view-all {
  color: #6366f1;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s ease;
}

.view-all:hover {
  color: #4f46e5;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #6b7280;
}

.post-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.post-card {
  background: white;
  border-radius: 16px;
  padding: 1.5rem;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid #e5e7eb;
}

.post-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  border-color: #6366f1;
}

.post-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.post-category {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  background: #eef2ff;
  color: #6366f1;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 600;
}

.post-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.post-tag {
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  background: #f3f4ff;
  color: #4b5563;
  font-size: 0.7rem;
}

.post-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 1rem;
  line-height: 1.5;
}

.post-meta {
  display: flex;
  gap: 1rem;
  font-size: 0.875rem;
  color: #6b7280;
  flex-wrap: wrap;
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.post-likes {
  color: #f97316;
  font-size: 0.875rem;
}

.post-item {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid #e5e7eb;
}

.post-item:hover {
  border-color: #6366f1;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.post-item-content {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.post-tags-small {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.post-tag-small {
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  background: #f3f4ff;
  color: #6b7280;
  font-size: 0.7rem;
}

.post-category-small {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  background: #eef2ff;
  color: #6366f1;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  width: fit-content;
}

.post-item-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1f2937;
}

@media (max-width: 768px) {
  .hero {
    padding: 3rem 1.5rem;
  }

  .hero-title {
    font-size: 2rem;
  }

  .hero-subtitle {
    font-size: 1rem;
  }

  .hero-actions {
    flex-direction: column;
  }

  .post-grid {
    grid-template-columns: 1fr;
  }
}
</style>

