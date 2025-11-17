<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { isAuthenticated } = useAuth()
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const posts = ref([])
const loading = ref(true)
const searchQuery = ref('')
const selectedCategory = ref('all')
const categories = ref(['all', '前端', '后端', '数据库', '运维', '其他'])

const currentPage = ref(0)
const totalPages = ref(0)

onMounted(async () => {
  await loadPosts()
})

const loadPosts = async () => {
  loading.value = true
  try {
    const params = new URLSearchParams({
      page: currentPage.value.toString(),
      size: '10'
    })
    
    if (searchQuery.value.trim()) {
      params.append('keyword', searchQuery.value.trim())
    }
    
    const response = await fetch(`${API_BASE_URL}/api/posts?${params}`)
    if (response.ok) {
      const data = await response.json()
      posts.value = data.content.map(post => ({
        id: post.id,
        title: post.title,
        author: post.authorNickname || post.authorName,
        authorAvatar: post.authorAvatar || null,
        createdAt: post.publishedAt || post.createdAt,
        views: post.views || 0,
        likes: post.likeCount || 0,
        category: post.category || '其他',
        summary: post.summary || ''
      }))
      totalPages.value = data.totalPages
    }
  } catch (error) {
    console.error('加载文档失败:', error)
  } finally {
    loading.value = false
  }
}

// 监听搜索和分类变化
watch([searchQuery, selectedCategory], () => {
  currentPage.value = 0
  loadPosts()
})

// 前端筛选（如果后端不支持分类筛选）
const filteredPosts = computed(() => {
  let result = posts.value
  
  if (selectedCategory.value !== 'all') {
    result = result.filter(post => post.category === selectedCategory.value)
  }
  
  // 搜索已经在后端完成，这里只做分类筛选
  return result
})
</script>

<template>
  <div class="post-list-page">
    <div class="page-header">
      <h1>技术文档</h1>
      <p>探索和分享技术知识</p>
    </div>

    <!-- 搜索和筛选 -->
    <div class="filters">
      <div class="search-box">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索文档..."
          class="search-input"
        />
        <span class="search-icon">🔍</span>
      </div>
      
      <div class="category-filters">
        <button
          v-for="category in categories"
          :key="category"
          :class="['category-btn', { active: selectedCategory === category }]"
          @click="selectedCategory = category"
        >
          {{ category === 'all' ? '全部' : category }}
        </button>
      </div>
    </div>

    <!-- 文档列表 -->
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="filteredPosts.length === 0" class="empty-state">
      <p>暂无文档</p>
    </div>
    <div v-else class="posts-container">
      <article
        v-for="post in filteredPosts"
        :key="post.id"
        class="post-card"
        @click="router.push(`/posts/${post.id}`)"
      >
        <div class="post-header">
          <span class="post-category">{{ post.category }}</span>
          <div class="post-metrics">
            <span class="post-views">👁 {{ post.views }}</span>
            <span class="post-likes">❤️ {{ post.likes }}</span>
          </div>
        </div>
        <h2 class="post-title">{{ post.title }}</h2>
        <p class="post-summary">{{ post.summary }}</p>
        <div class="post-footer">
          <div class="post-author">
            <div class="author-avatar">
              <img v-if="post.authorAvatar" 
                   :src="post.authorAvatar.startsWith('http') ? post.authorAvatar : `${API_BASE_URL}${post.authorAvatar}`" 
                   :alt="post.author"
                   @error="post.authorAvatar = null" />
              <span v-else>{{ post.author[0] }}</span>
            </div>
            <span>{{ post.author }}</span>
          </div>
          <span class="post-date">{{ post.createdAt }}</span>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.post-list-page {
  max-width: 100%;
}

.page-header {
  margin-bottom: 2rem;
}

.page-header h1 {
  font-size: 2.5rem;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 0.5rem;
}

.page-header p {
  color: #6b7280;
  font-size: 1.125rem;
}

.filters {
  background: white;
  border-radius: 16px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  border: 1px solid #e5e7eb;
}

.search-box {
  position: relative;
  margin-bottom: 1.5rem;
}

.search-input {
  width: 100%;
  padding: 0.75rem 1rem 0.75rem 3rem;
  border: 2px solid #e5e7eb;
  border-radius: 12px;
  font-size: 1rem;
  transition: border-color 0.2s ease;
}

.search-input:focus {
  outline: none;
  border-color: #6366f1;
}

.search-icon {
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  font-size: 1.25rem;
}

.category-filters {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.category-btn {
  padding: 0.5rem 1rem;
  border: 2px solid #e5e7eb;
  background: white;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  color: #6b7280;
  transition: all 0.2s ease;
}

.category-btn:hover {
  border-color: #6366f1;
  color: #6366f1;
}

.category-btn.active {
  background: #6366f1;
  border-color: #6366f1;
  color: white;
}

.loading,
.empty-state {
  text-align: center;
  padding: 4rem;
  color: #6b7280;
}

.posts-container {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.post-card {
  background: white;
  border-radius: 16px;
  padding: 2rem;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 1px solid #e5e7eb;
}

.post-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  border-color: #6366f1;
}

.post-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.post-category {
  padding: 0.25rem 0.75rem;
  background: #eef2ff;
  color: #6366f1;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 600;
}

.post-views {
  color: #6b7280;
  font-size: 0.875rem;
}

.post-likes {
  color: #f97316;
  font-size: 0.875rem;
}

.post-metrics {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.post-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 0.75rem;
  line-height: 1.4;
}

.post-summary {
  color: #6b7280;
  line-height: 1.6;
  margin-bottom: 1.5rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.post-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 1rem;
  border-top: 1px solid #e5e7eb;
}

.post-author {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: #374151;
  font-weight: 500;
}

.author-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 0.875rem;
  overflow: hidden;
  flex-shrink: 0;
}

.author-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.post-date {
  color: #9ca3af;
  font-size: 0.875rem;
}

@media (max-width: 768px) {
  .page-header h1 {
    font-size: 2rem;
  }

  .post-card {
    padding: 1.5rem;
  }

  .post-title {
    font-size: 1.25rem;
  }
}
</style>

