import { ref, computed } from 'vue'

const token = ref(localStorage.getItem('blog_token') || sessionStorage.getItem('blog_token') || null)
const user = ref(null)
const isGuest = ref(localStorage.getItem('blog_guest') === 'true' || sessionStorage.getItem('blog_guest') === 'true')
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

// 从存储中恢复token时，尝试获取用户信息
if (token.value) {
  fetch(`${API_BASE_URL}/api/users/me`, {
    headers: {
      'Authorization': `Bearer ${token.value}`
    }
  })
    .then(res => {
      if (res.ok) {
        return res.json()
      }
      // 如果失败，尝试使用 /api/auth/me
      return fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token.value}`
        }
      }).then(authRes => authRes.ok ? authRes.json() : null)
    })
    .then(data => {
      if (data) {
        // 如果是完整User对象，转换为UserInfo格式
        if (data.avatar !== undefined || data.email !== undefined) {
          user.value = {
            id: data.id,
            username: data.username,
            nickname: data.nickname,
            role: data.role?.name || data.role,
            email: data.email,
            avatar: data.avatar,
            bio: data.bio
          }
        } else {
          user.value = data
        }
      }
    })
    .catch(() => {
      // 如果获取失败，清除token
      token.value = null
      localStorage.removeItem('blog_token')
      sessionStorage.removeItem('blog_token')
    })
}

export function useAuth() {
  const isAuthenticated = computed(() => !!token.value)
  const isGuestMode = computed(() => isGuest.value && !token.value)

  const setToken = async (newToken, remember = false) => {
    token.value = newToken
    isGuest.value = false // 登录时清除游客状态
    if (remember) {
      localStorage.setItem('blog_token', newToken)
      sessionStorage.removeItem('blog_token')
      localStorage.removeItem('blog_guest')
      sessionStorage.removeItem('blog_guest')
    } else {
      sessionStorage.setItem('blog_token', newToken)
      localStorage.removeItem('blog_token')
      localStorage.removeItem('blog_guest')
      sessionStorage.removeItem('blog_guest')
    }
    
    // 获取用户信息（使用 /api/users/me 获取完整信息包括头像）
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/me`, {
        headers: {
          'Authorization': `Bearer ${newToken}`
        }
      })
      if (response.ok) {
        const fullUser = await response.json()
        // 转换为 UserInfo 格式
        user.value = {
          id: fullUser.id,
          username: fullUser.username,
          nickname: fullUser.nickname,
          role: fullUser.role?.name || fullUser.role,
          email: fullUser.email,
          avatar: fullUser.avatar,
          bio: fullUser.bio
        }
      } else {
        // 如果失败，尝试使用 /api/auth/me
        const authResponse = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: {
            'Authorization': `Bearer ${newToken}`
          }
        })
        if (authResponse.ok) {
          user.value = await authResponse.json()
        }
      }
    } catch (error) {
      console.error('获取用户信息失败:', error)
    }
  }

  const setUser = (userData) => {
    user.value = userData
  }

  const setGuest = (remember = false) => {
    isGuest.value = true
    token.value = null
    user.value = null
    if (remember) {
      localStorage.setItem('blog_guest', 'true')
      sessionStorage.removeItem('blog_guest')
      localStorage.removeItem('blog_token')
      sessionStorage.removeItem('blog_token')
    } else {
      sessionStorage.setItem('blog_guest', 'true')
      localStorage.removeItem('blog_guest')
      localStorage.removeItem('blog_token')
      sessionStorage.removeItem('blog_token')
    }
  }

  const logout = () => {
    token.value = null
    user.value = null
    isGuest.value = false
    localStorage.removeItem('blog_token')
    sessionStorage.removeItem('blog_token')
    localStorage.removeItem('blog_guest')
    sessionStorage.removeItem('blog_guest')
  }

  const getAuthHeader = () => {
    return token.value ? { 'Authorization': `Bearer ${token.value}` } : {}
  }

  return {
    token,
    user,
    isAuthenticated,
    isGuestMode,
    setToken,
    setUser,
    setGuest,
    logout,
    getAuthHeader
  }
}

