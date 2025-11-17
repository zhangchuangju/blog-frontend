<script setup>
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const route = useRoute()
const { isAuthenticated, isGuestMode, user, logout } = useAuth()
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const handleLogout = () => {
  logout()
  router.push('/login')
}

// 是否是登录页面
const isLoginPage = computed(() => route.name === 'Login')

// 登录页面不显示“游客模式”标记
const showGuestBadge = computed(() => {
  return !isLoginPage.value && isGuestMode.value
})

const goToCreate = () => {
  if (isGuestMode.value) {
    alert('游客模式无法创建文章，请先登录')
    router.push('/login')
    return
  }
  router.push('/posts/edit')
}
</script>

<template>
  <nav class="navbar">
    <div class="nav-container">
      <div class="nav-brand" @click="router.push('/')">
        <h1>技术博客</h1>
      </div>
      
      <div class="nav-links">
        <router-link to="/" class="nav-link">首页</router-link>
        <router-link to="/posts" class="nav-link">文档</router-link>
        <router-link v-if="isAuthenticated" to="/follows" class="nav-link">我的关注</router-link>
      </div>

      <div class="nav-actions">
        <template v-if="isAuthenticated">
          <button class="btn-create" @click="goToCreate">
            <span>✏️</span> 写文档
          </button>
          <router-link to="/profile" class="nav-link">
            <div class="user-avatar">
              <img v-if="user?.avatar" 
                   :src="user.avatar.startsWith('http') ? user.avatar : `${API_BASE_URL}${user.avatar}`" 
                   :alt="user?.nickname"
                   @error="user.avatar = null" />
              <span v-else>{{ user?.nickname?.[0] || 'U' }}</span>
            </div>
            <span class="user-name">{{ user?.nickname || '用户' }}</span>
          </router-link>
          <button class="btn-logout" @click="handleLogout">退出</button>
        </template>
        <template v-else-if="showGuestBadge">
          <span class="guest-badge">🚶 游客模式</span>
          <router-link to="/login" class="btn-login">登录</router-link>
        </template>
        <template v-else-if="!isLoginPage">
          <!-- 完全未登录（且不是登录页）：只显示“登录”按钮 -->
          <router-link to="/login" class="btn-login">登录</router-link>
        </template>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.navbar {
  background: #ffffff;
  border-bottom: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
}

.nav-brand {
  cursor: pointer;
  flex-shrink: 0;
}

.nav-brand h1 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #8b5cf6 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.nav-links {
  display: flex;
  gap: 2rem;
  flex: 1;
}

.nav-link {
  color: #6b7280;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.nav-link:hover {
  color: #6366f1;
}

.nav-link.router-link-active {
  color: #6366f1;
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-shrink: 0;
}

.btn-create {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;
  transition: transform 0.2s ease;
}

.btn-create:hover {
  transform: translateY(-1px);
}

.btn-login {
  padding: 0.5rem 1.5rem;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 500;
  transition: background 0.2s ease;
}

.btn-login:hover {
  background: #4f46e5;
}

.btn-logout {
  padding: 0.5rem 1rem;
  background: transparent;
  color: #6b7280;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
}

.btn-logout:hover {
  color: #ef4444;
  border-color: #ef4444;
}

.user-avatar {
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

.user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-name {
  font-weight: 500;
  color: #374151;
}

.guest-badge {
  padding: 0.5rem 1rem;
  background: #f3f4f6;
  color: #6b7280;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 500;
}

@media (max-width: 768px) {
  .nav-container {
    padding: 1rem;
    flex-wrap: wrap;
  }

  .nav-links {
    order: 3;
    width: 100%;
    justify-content: center;
    margin-top: 1rem;
  }

  .user-name {
    display: none;
  }
}
</style>

