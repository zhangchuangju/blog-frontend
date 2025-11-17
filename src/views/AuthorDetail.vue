<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const route = useRoute()
const router = useRouter()
const { isAuthenticated, isGuestMode, user, getAuthHeader } = useAuth()
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const author = ref(null)
const posts = ref([])
const loading = ref(true)
const isFollowing = ref(false)
const currentPage = ref(0)
const totalPages = ref(0)

onMounted(async () => {
  const authorId = route.params.id
  await Promise.all([
    loadAuthor(authorId),
    loadAuthorPosts(authorId),
    checkFollowStatus(authorId)
  ])
})

const loadAuthor = async (authorId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/users/${authorId}`)
    if (response.ok) {
      const userData = await response.json()
      author.value = {
        id: userData.id,
        username: userData.username,
        nickname: userData.nickname,
        avatar: userData.avatar,
        bio: userData.bio
      }
    }
  } catch (error) {
    console.error('加载作者信息失败:', error)
  }
}

const loadAuthorPosts = async (authorId) => {
  loading.value = true
  try {
    const response = await fetch(`${API_BASE_URL}/api/posts/author/${authorId}?page=${currentPage.value}&size=10`)
    if (response.ok) {
      const data = await response.json()
      posts.value = data.content || []
      totalPages.value = data.totalPages || 0
      
      // 如果还没有加载作者信息，从第一篇文章获取（作为后备）
      if (posts.value.length > 0 && !author.value) {
        const firstPost = posts.value[0]
        author.value = {
          id: firstPost.authorId || authorId,
          username: firstPost.authorName,
          nickname: firstPost.authorNickname,
          avatar: firstPost.authorAvatar,
          bio: null
        }
      }
    }
  } catch (error) {
    console.error('加载作者文章失败:', error)
  } finally {
    loading.value = false
  }
}

const checkFollowStatus = async (authorId) => {
  if (!isAuthenticated.value || isGuestMode.value) return
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/follows/check?type=USER&id=${authorId}`, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    if (response.ok) {
      const data = await response.json()
      isFollowing.value = data.isFollowing || false
    }
  } catch (error) {
    console.error('检查关注状态失败:', error)
  }
}

const handleToggleFollow = async () => {
  if (!isAuthenticated.value || isGuestMode.value) {
    if (isGuestMode.value) {
      alert('游客模式无法关注，请先登录')
    } else {
      router.push('/login')
    }
    return
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/follows/toggle?type=USER&id=${author.value.id}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    if (response.ok) {
      const data = await response.json()
      isFollowing.value = data.isFollowing
    }
  } catch (error) {
    console.error('关注/取消关注失败:', error)
    alert('操作失败')
  }
}

const handlePostClick = (postId) => {
  router.push(`/posts/${postId}`)
}

const handlePageChange = (page) => {
  currentPage.value = page
  loadAuthorPosts(route.params.id)
}
</script>

<template>
  <div class="author-detail">
    <div v-if="loading && !author" class="loading">加载中...</div>
    
    <div v-else-if="author" class="author-header">
      <div class="author-avatar-large">
        <img 
          v-if="author.avatar"
          :src="author.avatar.startsWith('http') ? author.avatar : `${API_BASE_URL}${author.avatar}`"
          :alt="author.nickname"
          @error="author.avatar = null"
        />
        <span v-else>{{ author.nickname?.[0] || author.username?.[0] || 'U' }}</span>
      </div>
      <div class="author-info">
        <h1>{{ author.nickname || author.username }}</h1>
        <p class="author-username">@{{ author.username }}</p>
        <p class="author-bio">{{ author.bio || '作者太懒了，什么也没写' }}</p>
        <button 
          v-if="isAuthenticated && !isGuestMode && user?.id !== author.id"
          :class="['btn-follow', { following: isFollowing }]"
          @click="handleToggleFollow"
        >
          {{ isFollowing ? '已关注' : '关注' }}
        </button>
      </div>
    </div>

    <div class="posts-section">
      <h2>文章列表</h2>
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="posts.length === 0" class="empty-state">
        <p>该作者还没有发布任何文章</p>
      </div>
      <div v-else class="posts-list">
        <article
          v-for="post in posts"
          :key="post.id"
          class="post-item"
          @click="handlePostClick(post.id)"
        >
          <h3 class="post-title">{{ post.title }}</h3>
          <p class="post-summary">{{ post.summary }}</p>
          <div class="post-meta">
            <span class="post-date">{{ post.publishedAt || post.createdAt }}</span>
            <span class="post-views">👁 {{ post.views || 0 }}</span>
            <span class="post-category">{{ post.category || '其他' }}</span>
          </div>
        </article>
      </div>

      <!-- 分页 -->
      <div v-if="totalPages > 1" class="pagination">
        <button 
          :disabled="currentPage === 0"
          @click="handlePageChange(currentPage - 1)"
          class="page-btn"
        >
          上一页
        </button>
        <span class="page-info">第 {{ currentPage + 1 }} / {{ totalPages }} 页</span>
        <button 
          :disabled="currentPage >= totalPages - 1"
          @click="handlePageChange(currentPage + 1)"
          class="page-btn"
        >
          下一页
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.author-detail {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #6b7280;
}

.author-header {
  background: white;
  border-radius: 16px;
  padding: 2rem;
  margin-bottom: 2rem;
  display: flex;
  align-items: center;
  gap: 2rem;
  border: 1px solid #e5e7eb;
}

.author-avatar-large {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 3rem;
  font-weight: 700;
  flex-shrink: 0;
  overflow: hidden;
}

.author-avatar-large img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.author-info {
  flex: 1;
}

.author-info h1 {
  margin: 0 0 0.5rem 0;
  font-size: 2rem;
  font-weight: 700;
  color: #1f2937;
}

.author-username {
  margin: 0 0 0.5rem 0;
  color: #6b7280;
  font-size: 1rem;
}

.author-bio {
  margin: 0 0 1rem 0;
  color: #6b7280;
  font-size: 0.875rem;
  line-height: 1.5;
  max-width: 600px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.btn-follow {
  padding: 0.75rem 1.5rem;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 500;
  transition: background 0.2s;
}

.btn-follow:hover {
  background: #4f46e5;
}

.btn-follow.following {
  background: #10b981;
}

.btn-follow.following:hover {
  background: #059669;
}

.posts-section {
  background: white;
  border-radius: 16px;
  padding: 2rem;
  border: 1px solid #e5e7eb;
}

.posts-section h2 {
  margin: 0 0 1.5rem 0;
  font-size: 1.5rem;
  font-weight: 600;
  color: #1f2937;
}

.empty-state {
  text-align: center;
  padding: 3rem;
  color: #6b7280;
}

.posts-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.post-item {
  padding: 1.5rem;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.post-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.post-title {
  margin: 0 0 0.5rem 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
}

.post-summary {
  margin: 0 0 1rem 0;
  color: #6b7280;
  line-height: 1.6;
}

.post-meta {
  display: flex;
  gap: 1rem;
  font-size: 0.875rem;
  color: #9ca3af;
}

.post-category {
  color: #6366f1;
  font-weight: 500;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 2rem;
  border-top: 1px solid #e5e7eb;
}

.page-btn {
  padding: 0.5rem 1rem;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.2s;
}

.page-btn:hover:not(:disabled) {
  background: #4f46e5;
}

.page-btn:disabled {
  background: #e5e7eb;
  color: #9ca3af;
  cursor: not-allowed;
}

.page-info {
  color: #6b7280;
  font-weight: 500;
}
</style>

