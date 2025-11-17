import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Login from '../views/Login.vue'
import PostList from '../views/PostList.vue'
import PostDetail from '../views/PostDetail.vue'
import PostEdit from '../views/PostEdit.vue'
import Profile from '../views/Profile.vue'
import MyFollows from '../views/MyFollows.vue'
import AuthorDetail from '../views/AuthorDetail.vue'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/login',
    name: 'Login',
    component: Login
  },
  {
    path: '/posts',
    name: 'PostList',
    component: PostList
  },
  {
    path: '/posts/:id',
    name: 'PostDetail',
    component: PostDetail
  },
  {
    path: '/posts/edit/:id?',
    name: 'PostEdit',
    component: PostEdit,
    meta: { requiresAuth: true }
  },
  {
    path: '/profile',
    name: 'Profile',
    component: Profile,
    meta: { requiresAuth: true }
  },
  {
    path: '/follows',
    name: 'MyFollows',
    component: MyFollows,
    meta: { requiresAuth: true }
  },
  {
    path: '/author/:id',
    name: 'AuthorDetail',
    component: AuthorDetail
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫：检查登录状态
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('blog_token') || sessionStorage.getItem('blog_token')
  const isGuest = localStorage.getItem('blog_guest') === 'true' || sessionStorage.getItem('blog_guest') === 'true'
  
  // 需要认证的页面，游客无法访问
  if (to.meta.requiresAuth && (!token || isGuest)) {
    if (isGuest) {
      alert('游客模式无法访问此页面，请先登录')
    }
    next({ name: 'Login', query: { redirect: to.fullPath } })
  } else {
    next()
  }
})

export default router

