<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { isAuthenticated, getAuthHeader } = useAuth()
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const activeTab = ref('authors') // 'authors' 或 'posts'
const followedAuthors = ref([])
const followedPosts = ref([])
const loading = ref(true)
const authorsPage = ref(0)
const postsPage = ref(0)
const authorsTotalPages = ref(0)
const postsTotalPages = ref(0)

onMounted(() => {
  if (!isAuthenticated.value) {
    router.push('/login')
    return
  }
  loadFollowedAuthors()
  loadFollowedPosts()
})

const loadFollowedAuthors = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/follows/users?page=${authorsPage.value}&size=10`, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    if (response.ok) {
      const data = await response.json()
      followedAuthors.value = data.content || []
      authorsTotalPages.value = data.totalPages || 0
    }
  } catch (error) {
    console.error('加载关注的作者失败:', error)
  } finally {
    loading.value = false
  }
}

const loadFollowedPosts = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/follows/posts?page=${postsPage.value}&size=10`, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    if (response.ok) {
      const data = await response.json()
      followedPosts.value = data.content || []
      postsTotalPages.value = data.totalPages || 0
    }
  } catch (error) {
    console.error('加载关注的文章失败:', error)
  }
}

const handleAuthorClick = (authorId) => {
  router.push(`/author/${authorId}`)
}

const handlePostClick = (postId) => {
  router.push(`/posts/${postId}`)
}

const handleUnfollowAuthor = async (authorId, event) => {
  event.stopPropagation()
  if (!confirm('确定要取消关注这个作者吗？')) return
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/follows/toggle?type=USER&id=${authorId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    if (response.ok) {
      await loadFollowedAuthors()
    }
  } catch (error) {
    console.error('取消关注失败:', error)
    alert('取消关注失败')
  }
}

const handleUnfollowPost = async (postId, event) => {
  event.stopPropagation()
  if (!confirm('确定要取消关注这篇文章吗？')) return
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/follows/toggle?type=POST&id=${postId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    if (response.ok) {
      await loadFollowedPosts()
    }
  } catch (error) {
    console.error('取消关注失败:', error)
    alert('取消关注失败')
  }
}
</script>

<template>
  <div class="my-follows">
    <div class="page-header">
      <h1>我的关注</h1>
    </div>

    <div class="tabs">
      <button 
        :class="['tab', { active: activeTab === 'authors' }]"
        @click="activeTab = 'authors'"
      >
        关注的作者 ({{ followedAuthors.length }})
      </button>
      <button 
        :class="['tab', { active: activeTab === 'posts' }]"
        @click="activeTab = 'posts'"
      >
        关注的文章 ({{ followedPosts.length }})
      </button>
    </div>

    <div v-if="loading" class="loading">加载中...</div>

    <!-- 关注的作者列表 -->
    <div v-else-if="activeTab === 'authors'" class="authors-list">
      <div v-if="followedAuthors.length === 0" class="empty-state">
        <p>还没有关注任何作者</p>
        <router-link to="/posts" class="btn-primary">去发现作者</router-link>
      </div>
      <div v-else class="authors-grid">
        <div
          v-for="author in followedAuthors"
          :key="author.id"
          class="author-card"
          @click="handleAuthorClick(author.id)"
        >
          <div class="author-avatar">
            <img 
              v-if="author.avatar"
              :src="author.avatar.startsWith('http') ? author.avatar : `${API_BASE_URL}${author.avatar}`"
              :alt="author.nickname"
              @error="author.avatar = null"
            />
            <span v-else>{{ author.nickname?.[0] || author.username?.[0] || 'U' }}</span>
          </div>
          <div class="author-info">
            <h3>{{ author.nickname || author.username }}</h3>
            <p class="author-username">@{{ author.username }}</p>
            <p class="author-bio">{{ author.bio || '作者太懒了，什么也没写' }}</p>
          </div>
          <button 
            class="btn-unfollow"
            @click="handleUnfollowAuthor(author.id, $event)"
          >
            取消关注
          </button>
        </div>
      </div>
    </div>

    <!-- 关注的文章列表 -->
    <div v-else-if="activeTab === 'posts'" class="posts-list">
      <div v-if="followedPosts.length === 0" class="empty-state">
        <p>还没有关注任何文章</p>
        <router-link to="/posts" class="btn-primary">去发现文章</router-link>
      </div>
      <div v-else>
        <article
          v-for="post in followedPosts"
          :key="post.id"
          class="post-item"
          @click="handlePostClick(post.id)"
        >
          <h3 class="post-title">{{ post.title }}</h3>
          <p class="post-summary">{{ post.summary }}</p>
          <div class="post-meta">
            <span class="post-author">{{ post.authorNickname || post.authorName }}</span>
            <span class="post-date">{{ post.publishedAt || post.createdAt }}</span>
            <span class="post-views">👁 {{ post.views || 0 }}</span>
          </div>
          <button 
            class="btn-unfollow-small"
            @click="handleUnfollowPost(post.id, $event)"
          >
            取消关注
          </button>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
.my-follows {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.page-header {
  margin-bottom: 2rem;
}

.page-header h1 {
  font-size: 2rem;
  font-weight: 700;
  color: #1f2937;
}

.tabs {
  display: flex;
  gap: 1rem;
  margin-bottom: 2rem;
  border-bottom: 2px solid #e5e7eb;
}

.tab {
  padding: 0.75rem 1.5rem;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 500;
  color: #6b7280;
  transition: all 0.2s;
}

.tab:hover {
  color: #6366f1;
}

.tab.active {
  color: #6366f1;
  border-bottom-color: #6366f1;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #6b7280;
}

.empty-state {
  text-align: center;
  padding: 4rem 2rem;
  color: #6b7280;
}

.empty-state p {
  margin-bottom: 1rem;
  font-size: 1.125rem;
}

.btn-primary {
  display: inline-block;
  padding: 0.75rem 1.5rem;
  background: #6366f1;
  color: white;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 500;
  transition: background 0.2s;
}

.btn-primary:hover {
  background: #4f46e5;
}

.authors-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.author-card {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 1.5rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  cursor: pointer;
  transition: all 0.2s;
}

.author-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.author-avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  font-weight: 700;
  flex-shrink: 0;
  overflow: hidden;
}

.author-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.author-info {
  flex: 1;
}

.author-info h3 {
  margin: 0 0 0.25rem 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #1f2937;
}

.author-username {
  margin: 0 0 0.25rem 0;
  color: #6b7280;
  font-size: 0.875rem;
}

.author-bio {
  margin: 0;
  color: #6b7280;
  font-size: 0.75rem;
  line-height: 1.4;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.btn-unfollow {
  padding: 0.5rem 1rem;
  background: #ef4444;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 500;
  transition: background 0.2s;
}

.btn-unfollow:hover {
  background: #dc2626;
}

.posts-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.post-item {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 1.5rem;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}

.post-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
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

.post-author {
  font-weight: 500;
  color: #6366f1;
}

.btn-unfollow-small {
  position: absolute;
  top: 1.5rem;
  right: 1.5rem;
  padding: 0.375rem 0.75rem;
  background: #ef4444;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.75rem;
  font-weight: 500;
  transition: background 0.2s;
}

.btn-unfollow-small:hover {
  background: #dc2626;
}
</style>

