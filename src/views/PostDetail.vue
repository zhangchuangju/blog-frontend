<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const route = useRoute()
const router = useRouter()
const { isAuthenticated, isGuestMode, user, getAuthHeader } = useAuth()
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const post = ref(null)
const loading = ref(true)
const canEdit = ref(false)
const isFollowingAuthor = ref(false)
const isFollowingPost = ref(false)
const isLiked = ref(false)
const likeCount = ref(0)

onMounted(async () => {
  const postId = route.params.id
  try {
    const response = await fetch(`${API_BASE_URL}/api/posts/${postId}`)
    if (response.ok) {
      const data = await response.json()
      post.value = {
        id: data.id,
        title: data.title,
        author: data.authorNickname || data.authorName,
        authorId: data.authorId,
        authorAvatar: data.authorAvatar || null,
        authorBio: data.authorBio || null,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
        views: data.views || 0,
        category: data.category || '其他',
        content: data.content,
        tags: data.tags || []
      }
      likeCount.value = data.likeCount ?? 0
      // 获取当前用户是否已点赞（需要登录）
      if (isAuthenticated.value && !isGuestMode.value) {
        try {
          const likedRes = await fetch(`${API_BASE_URL}/api/posts/${postId}/liked`, {
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeader()
            }
          })
          if (likedRes.ok) {
            isLiked.value = await likedRes.json()
          }
        } catch (e) {
          console.error('加载点赞状态失败:', e)
        }
      }
      canEdit.value = isAuthenticated.value && user.value?.id === post.value.authorId
      
      // 检查关注状态（游客无法关注）
      if (isAuthenticated.value && !isGuestMode.value) {
        await Promise.all([
          checkFollowStatus('USER', post.value.authorId),
          checkFollowStatus('POST', post.value.id)
        ])
      }
    } else {
      post.value = null
    }
  } catch (error) {
    console.error('加载文档失败:', error)
    post.value = null
  } finally {
    loading.value = false
  }
})

const checkFollowStatus = async (type, id) => {
  if (!isAuthenticated.value) return
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/follows/check?type=${type}&id=${id}`, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    if (response.ok) {
      const data = await response.json()
      if (type === 'USER') {
        isFollowingAuthor.value = data.isFollowing || false
      } else {
        isFollowingPost.value = data.isFollowing || false
      }
    }
  } catch (error) {
    console.error('检查关注状态失败:', error)
  }
}

const handleToggleFollowAuthor = async () => {
  if (!isAuthenticated.value || isGuestMode.value) {
    if (isGuestMode.value) {
      alert('游客模式无法关注，请先登录')
    } else {
      router.push('/login')
    }
    return
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/follows/toggle?type=USER&id=${post.value.authorId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    if (response.ok) {
      const data = await response.json()
      isFollowingAuthor.value = data.isFollowing
    }
  } catch (error) {
    console.error('关注/取消关注作者失败:', error)
    alert('操作失败')
  }
}

const handleToggleFollowPost = async () => {
  if (!isAuthenticated.value || isGuestMode.value) {
    if (isGuestMode.value) {
      alert('游客模式无法关注，请先登录')
    } else {
      router.push('/login')
    }
    return
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/follows/toggle?type=POST&id=${post.value.id}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    if (response.ok) {
      const data = await response.json()
      isFollowingPost.value = data.isFollowing
    }
  } catch (error) {
    console.error('关注/取消关注文章失败:', error)
    alert('操作失败')
  }
}

const handleAuthorClick = () => {
  router.push(`/author/${post.value.authorId}`)
}

const handleEdit = () => {
  router.push(`/posts/edit/${post.value.id}`)
}

const handleToggleLike = async () => {
  if (!isAuthenticated.value || isGuestMode.value) {
    if (isGuestMode.value) {
      alert('游客模式无法点赞，请先登录')
    } else {
      router.push('/login')
    }
    return
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/posts/${post.value.id}/like`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    if (response.ok) {
      const liked = await response.json()
      isLiked.value = liked
      likeCount.value += liked ? 1 : -1
      if (likeCount.value < 0) likeCount.value = 0
    }
  } catch (error) {
    console.error('点赞/取消点赞失败:', error)
    alert('操作失败')
  }
}

const handleDelete = async () => {
  if (!confirm('确定要删除这篇文档吗？此操作不可恢复。')) {
    return
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/posts/${post.value.id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    
    if (response.ok) {
      alert('文档已删除')
      router.push('/posts')
    } else {
      const errorData = await response.json().catch(() => ({}))
      alert(errorData.message || '删除失败')
    }
  } catch (error) {
    console.error('删除文档失败:', error)
    alert('删除失败，请稍后再试')
  }
}
</script>

<template>
  <div class="post-detail">
    <div v-if="loading" class="loading">加载中...</div>
    <article v-else-if="post" class="post-content">
      <div class="post-header">
        <div class="post-meta-top">
          <span class="post-category">{{ post.category }}</span>
          <span class="post-views">👁 {{ post.views }} 次浏览</span>
          <button class="post-like" @click.stop="handleToggleLike">
            <span v-if="isLiked">❤️</span>
            <span v-else>🤍</span>
            <span class="post-like-count">{{ likeCount }}</span>
          </button>
        </div>
        <h1 class="post-title">{{ post.title }}</h1>
        <div class="post-author-info">
          <div class="author" @click="handleAuthorClick" style="cursor: pointer;">
            <div class="author-avatar">
              <img v-if="post.authorAvatar" 
                   :src="post.authorAvatar.startsWith('http') ? post.authorAvatar : `${API_BASE_URL}${post.authorAvatar}`" 
                   :alt="post.author"
                   @error="post.authorAvatar = null" />
              <span v-else>{{ post.author[0] }}</span>
            </div>
            <div>
              <div class="author-name">{{ post.author }}</div>
              <div class="post-date">{{ post.createdAt }}</div>
              <div class="author-bio">{{ post.authorBio || '作者太懒了，什么也没写' }}</div>
            </div>
          </div>
          <div class="post-actions">
            <button 
              v-if="isAuthenticated && !isGuestMode && !canEdit"
              :class="['btn-follow', { following: isFollowingAuthor }]"
              @click.stop="handleToggleFollowAuthor"
            >
              {{ isFollowingAuthor ? '已关注作者' : '关注作者' }}
            </button>
            <button 
              v-if="isAuthenticated && !isGuestMode && !canEdit"
              :class="['btn-follow-post', { following: isFollowingPost }]"
              @click.stop="handleToggleFollowPost"
            >
              {{ isFollowingPost ? '已关注文章' : '关注文章' }}
            </button>
            <button v-if="canEdit" class="btn-edit" @click="handleEdit">编辑</button>
            <button v-if="canEdit" class="btn-delete" @click="handleDelete">删除</button>
          </div>
        </div>
      </div>
      
      <div class="post-body" v-html="post.content.replace(/\n/g, '<br>')"></div>
      
      <div class="post-footer">
        <div class="post-tags" v-if="post.tags && post.tags.length > 0">
          <span v-for="tag in post.tags" :key="tag" class="tag">{{ tag }}</span>
        </div>
      </div>
    </article>
    <div v-else class="not-found">
      <p>文档不存在</p>
    </div>
  </div>
</template>

<style scoped>
.post-detail {
  max-width: 800px;
  margin: 0 auto;
}

.loading,
.not-found {
  text-align: center;
  padding: 4rem;
  color: #6b7280;
}

.post-content {
  background: white;
  border-radius: 16px;
  padding: 3rem;
  border: 1px solid #e5e7eb;
}

.post-header {
  margin-bottom: 2rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid #e5e7eb;
}

.post-meta-top {
  display: flex;
  gap: 1rem;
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

.post-like {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  border: 1px solid #e5e7eb;
  background: #f9fafb;
  cursor: pointer;
  font-size: 0.875rem;
  color: #6b7280;
}

.post-like:hover {
  background: #f3f4f6;
}

.post-like-count {
  min-width: 1.5rem;
  text-align: right;
}

.post-title {
  font-size: 2.5rem;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 1.5rem;
  line-height: 1.3;
}

.post-author-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.author {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.author-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 1.25rem;
  overflow: hidden;
  flex-shrink: 0;
}

.author-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.author-name {
  font-weight: 600;
  color: #374151;
  margin-bottom: 0.25rem;
}

.post-date {
  color: #9ca3af;
  font-size: 0.875rem;
}

.author-bio {
  color: #6b7280;
  font-size: 0.875rem;
  margin-top: 0.25rem;
  max-width: 400px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.btn-edit {
  padding: 0.5rem 1rem;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.2s ease;
}

.btn-edit:hover {
  background: #4f46e5;
}

.post-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.btn-follow {
  padding: 0.5rem 1rem;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.2s ease;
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

.btn-follow-post {
  padding: 0.5rem 1rem;
  background: #8b5cf6;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.2s ease;
}

.btn-follow-post:hover {
  background: #7c3aed;
}

.btn-follow-post.following {
  background: #10b981;
}

.btn-follow-post.following:hover {
  background: #059669;
}

.btn-delete {
  padding: 0.5rem 1rem;
  background: #ef4444;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.2s ease;
}

.btn-delete:hover {
  background: #dc2626;
}

.post-body {
  line-height: 1.8;
  color: #374151;
  font-size: 1.125rem;
  margin-bottom: 2rem;
}

.post-body :deep(h1),
.post-body :deep(h2),
.post-body :deep(h3) {
  margin-top: 2rem;
  margin-bottom: 1rem;
  color: #1f2937;
  font-weight: 700;
}

.post-body :deep(h1) {
  font-size: 2rem;
}

.post-body :deep(h2) {
  font-size: 1.5rem;
}

.post-body :deep(h3) {
  font-size: 1.25rem;
}

.post-body :deep(code) {
  background: #f3f4f6;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  font-size: 0.9em;
}

.post-body :deep(pre) {
  background: #1f2937;
  color: #f9fafb;
  padding: 1.5rem;
  border-radius: 8px;
  overflow-x: auto;
  margin: 1.5rem 0;
}

.post-body :deep(pre code) {
  background: transparent;
  color: inherit;
  padding: 0;
}

.post-footer {
  padding-top: 2rem;
  border-top: 1px solid #e5e7eb;
}

.post-tags {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.tag {
  padding: 0.25rem 0.75rem;
  background: #f3f4f6;
  color: #6b7280;
  border-radius: 6px;
  font-size: 0.875rem;
}

@media (max-width: 768px) {
  .post-content {
    padding: 2rem 1.5rem;
  }

  .post-title {
    font-size: 1.75rem;
  }
}
</style>

