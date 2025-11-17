<script setup>
import { reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const route = useRoute()
const { setToken, setUser, setGuest } = useAuth()

const isRegister = ref(false)

const loginForm = reactive({
  username: '',
  password: '',
  rememberMe: false
})

const registerForm = reactive({
  username: '',
  password: '',
  nickname: '',
  email: ''
})

const loading = ref(false)
const message = reactive({
  type: '',
  text: ''
})

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const resetMessage = () => {
  message.type = ''
  message.text = ''
}

const switchMode = () => {
  isRegister.value = !isRegister.value
  resetMessage()
  loginForm.username = ''
  loginForm.password = ''
  loginForm.rememberMe = false
  registerForm.username = ''
  registerForm.password = ''
  registerForm.nickname = ''
  registerForm.email = ''
}

const submitLogin = async () => {
  if (!loginForm.username.trim() || !loginForm.password.trim()) {
    message.type = 'error'
    message.text = '请输入用户名和密码'
    return
  }

  try {
    resetMessage()
    loading.value = true

    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: loginForm.username,
        password: loginForm.password
      })
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}))
      throw new Error(errorBody.message ?? '登录失败，请检查账号密码')
    }

    const data = await response.json()
    const token = data.token ?? data.accessToken

    if (token) {
      setToken(token, loginForm.rememberMe)
      if (data.user) {
        setUser(data.user)
      }
    }

    message.type = 'success'
    message.text = '登录成功，正在跳转...'
    
    setTimeout(() => {
      const redirect = route.query.redirect || '/'
      router.push(redirect)
    }, 1000)
  } catch (error) {
    message.type = 'error'
    message.text = error instanceof Error ? error.message : '登录失败，请稍后再试'
  } finally {
    loading.value = false
  }
}

const handleGuestLogin = () => {
  setGuest(false)
  const redirect = route.query.redirect || '/'
  router.push(redirect)
}

const submitRegister = async () => {
  if (!registerForm.username.trim() || !registerForm.password.trim() || !registerForm.nickname.trim()) {
    message.type = 'error'
    message.text = '请填写所有必填项'
    return
  }

  if (registerForm.password.length < 6) {
    message.type = 'error'
    message.text = '密码长度至少6个字符'
    return
  }

  try {
    resetMessage()
    loading.value = true

    const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: registerForm.username,
        password: registerForm.password,
        nickname: registerForm.nickname,
        email: registerForm.email || undefined
      })
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}))
      throw new Error(errorBody.message ?? '注册失败，请稍后再试')
    }

    message.type = 'success'
    message.text = '注册成功！正在切换到登录页面...'
    
    setTimeout(() => {
      isRegister.value = false
      loginForm.username = registerForm.username
      registerForm.username = ''
      registerForm.password = ''
      registerForm.nickname = ''
      registerForm.email = ''
      message.text = '请使用新账号登录'
    }, 2000)
  } catch (error) {
    message.type = 'error'
    message.text = error instanceof Error ? error.message : '注册失败，请稍后再试'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-container">
    <section class="brand-panel">
      <div class="brand-content">
        <h1>个人博客管理后台</h1>
        <p>记录灵感、发布文章、管理评论与分类。</p>
      </div>
    </section>
    <section class="form-panel">
      <!-- 登录表单 -->
      <form v-if="!isRegister" class="login-form" @submit.prevent="submitLogin">
        <h2>欢迎登录</h2>
        <p class="subtitle">请输入账号信息</p>

        <label class="field">
          <span>用户名</span>
          <input
            v-model="loginForm.username"
            autocomplete="username"
            placeholder="请输入用户名"
            type="text"
            required
          />
        </label>

        <label class="field">
          <span>密码</span>
          <input
            v-model="loginForm.password"
            autocomplete="current-password"
            placeholder="请输入密码"
            type="password"
            required
          />
        </label>

        <label class="remember">
          <input v-model="loginForm.rememberMe" type="checkbox" />
          <span>记住我</span>
        </label>

        <button class="submit-btn" :disabled="loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>

        <div class="divider">
          <span>或</span>
        </div>

        <button type="button" class="btn-guest" @click="handleGuestLogin">
          🚶 游客登录
        </button>
        <p class="guest-hint">游客可以浏览文章，但无法关注和创建内容</p>

        <p class="switch-mode">
          还没有账号？
          <a href="#" @click.prevent="switchMode">创建账号</a>
        </p>

        <p v-if="message.text" class="message" :class="message.type">
          {{ message.text }}
        </p>
      </form>

      <!-- 注册表单 -->
      <form v-else class="login-form" @submit.prevent="submitRegister">
        <h2>用户注册</h2>
        <p class="subtitle">创建您的账号</p>

        <label class="field">
          <span>用户名 <span class="required">*</span></span>
          <input
            v-model="registerForm.username"
            autocomplete="username"
            placeholder="3-20个字符"
            type="text"
            required
            minlength="3"
            maxlength="20"
          />
        </label>

        <label class="field">
          <span>密码 <span class="required">*</span></span>
          <input
            v-model="registerForm.password"
            autocomplete="new-password"
            placeholder="至少6个字符"
            type="password"
            required
            minlength="6"
            maxlength="20"
          />
        </label>

        <label class="field">
          <span>昵称 <span class="required">*</span></span>
          <input
            v-model="registerForm.nickname"
            autocomplete="nickname"
            placeholder="请输入昵称"
            type="text"
            required
            maxlength="20"
          />
        </label>

        <label class="field">
          <span>邮箱</span>
          <input
            v-model="registerForm.email"
            autocomplete="email"
            placeholder="请输入邮箱（可选）"
            type="email"
          />
        </label>

        <button class="submit-btn" :disabled="loading">
          {{ loading ? '注册中...' : '注册' }}
        </button>

        <div class="divider">
          <span>或</span>
        </div>

        <button type="button" class="btn-guest" @click="handleGuestLogin">
          🚶 游客登录
        </button>
        <p class="guest-hint">游客可以浏览文章，但无法关注和创建内容</p>

        <p class="switch-mode">
          已有账号？
          <a href="#" @click.prevent="switchMode">立即登录</a>
        </p>

        <p v-if="message.text" class="message" :class="message.type">
          {{ message.text }}
        </p>
      </form>
    </section>
  </div>
</template>

<style scoped>
.login-container {
  display: grid;
  min-height: 100vh;
  background: linear-gradient(135deg, #f6f8fb 0%, #eef2f7 100%);
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
}

.brand-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3rem 2rem;
  color: #ffffff;
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #8b5cf6 100%);
}

.brand-content {
  max-width: 360px;
  text-align: center;
}

.brand-content h1 {
  margin-bottom: 1rem;
  font-size: 2rem;
  font-weight: 700;
}

.brand-content p {
  font-size: 1rem;
  line-height: 1.8;
  color: rgba(255, 255, 255, 0.9);
}

.form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3rem 2rem;
  background-color: rgba(255, 255, 255, 0.9);
}

.login-form {
  width: 100%;
  max-width: 380px;
  padding: 2.5rem 2rem;
  background: #ffffff;
  border-radius: 24px;
  box-shadow:
    0 20px 45px rgba(79, 70, 229, 0.1),
    0 10px 20px rgba(15, 23, 42, 0.05);
}

.login-form h2 {
  margin-bottom: 0.25rem;
  font-size: 1.75rem;
  font-weight: 600;
  color: #1f2937;
  text-align: center;
}

.subtitle {
  margin-bottom: 2rem;
  font-size: 0.95rem;
  color: #6b7280;
  text-align: center;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
  font-size: 0.95rem;
  color: #374151;
}

.field input {
  padding: 0.75rem 1rem;
  border: 1px solid #d1d5db;
  border-radius: 12px;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.field input:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.15);
}

.remember {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1.75rem;
  font-size: 0.9rem;
  color: #4b5563;
  cursor: pointer;
  user-select: none;
}

.remember input {
  width: 16px;
  height: 16px;
}

.submit-btn {
  width: 100%;
  padding: 0.85rem 1rem;
  font-size: 1rem;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #8b5cf6 100%);
  border: none;
  border-radius: 14px;
  cursor: pointer;
  transition: transform 0.2s ease;
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-1px);
}

.submit-btn:disabled {
  opacity: 0.75;
  cursor: not-allowed;
}

.message {
  margin-top: 1.5rem;
  padding: 0.75rem;
  border-radius: 12px;
  font-size: 0.9rem;
  text-align: center;
}

.message.success {
  color: #047857;
  background-color: rgba(16, 185, 129, 0.12);
}

.message.error {
  color: #b91c1c;
  background-color: rgba(248, 113, 113, 0.12);
}

.switch-mode {
  margin-top: 1.5rem;
  text-align: center;
  font-size: 0.9rem;
  color: #6b7280;
}

.switch-mode a {
  color: #6366f1;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s ease;
}

.switch-mode a:hover {
  color: #4f46e5;
  text-decoration: underline;
}

.required {
  color: #ef4444;
}

.divider {
  display: flex;
  align-items: center;
  margin: 1.5rem 0;
  text-align: center;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  border-bottom: 1px solid #e5e7eb;
}

.divider span {
  padding: 0 1rem;
  color: #9ca3af;
  font-size: 0.875rem;
}

.btn-guest {
  width: 100%;
  padding: 0.85rem 1rem;
  font-size: 1rem;
  font-weight: 600;
  color: #6366f1;
  background: #f3f4f6;
  border: 2px solid #e5e7eb;
  border-radius: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-guest:hover {
  background: #e5e7eb;
  border-color: #d1d5db;
  transform: translateY(-1px);
}

.guest-hint {
  margin-top: 0.5rem;
  text-align: center;
  font-size: 0.75rem;
  color: #9ca3af;
}

@media (max-width: 768px) {
  .login-container {
    grid-template-columns: 1fr;
  }

  .brand-panel {
    padding: 2.5rem 1.5rem;
  }

  .form-panel {
    padding: 2rem 1.5rem;
  }

  .login-form {
    padding: 2rem 1.5rem;
  }
}
</style>

