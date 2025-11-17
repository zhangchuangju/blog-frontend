<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { user, getAuthHeader, setUser } = useAuth()
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const userPosts = ref([])
const loading = ref(true)
const editing = ref(false)
const showCropper = ref(false)
const avatarFile = ref(null)
const avatarPreview = ref(null)
const uploading = ref(false)
const cropX = ref(100)
const cropY = ref(100)
const cropSize = ref(200)
const isDraggingCrop = ref(false)
const dragStartX = ref(0)
const dragStartY = ref(0)
const imageInfo = ref({ width: 0, height: 0, scale: 1, offsetX: 0, offsetY: 0 })
const editForm = ref({
  nickname: '',
  avatar: '',
  bio: ''
})
const stats = ref({
  totalPosts: 0,
  totalViews: 0,
  totalLikes: 0
})

onMounted(async () => {
  await Promise.all([loadUserPosts(), loadStats()])
  loadUserInfo()
})

const loadUserInfo = () => {
  if (user.value) {
    editForm.value = {
      nickname: user.value.nickname || '',
      avatar: user.value.avatar || '',
      bio: user.value.bio || ''
    }
  }
}

// 初始化图片信息（等比例放大填满容器）
const initImageInfo = (img) => {
  const containerSize = 400
  const imgWidth = img.naturalWidth || img.width
  const imgHeight = img.naturalHeight || img.height
  
  if (!imgWidth || !imgHeight || imgWidth === 0 || imgHeight === 0) {
    console.warn('图片尺寸无效:', imgWidth, imgHeight)
    return
  }
  
  console.log('初始化图片，尺寸:', imgWidth, 'x', imgHeight)
  
  const imgAspect = imgWidth / imgHeight
  const containerAspect = 1 // 容器是正方形
  
  // 计算缩放，使图片能完全覆盖容器（类似 object-fit: cover）
  let scale = 1
  if (imgAspect > containerAspect) {
    // 图片更宽，以高度为准，确保高度填满
    scale = containerSize / imgHeight
  } else {
    // 图片更高或等宽，以宽度为准，确保宽度填满
    scale = containerSize / imgWidth
  }
  
  // 居中位置
  const scaledWidth = imgWidth * scale
  const scaledHeight = imgHeight * scale
  const offsetX = (containerSize - scaledWidth) / 2
  const offsetY = (containerSize - scaledHeight) / 2
  
  console.log('缩放比例:', scale, '偏移:', offsetX, offsetY)
  
  imageInfo.value = {
    width: imgWidth,
    height: imgHeight,
    scale,
    offsetX,
    offsetY
  }
  
  // 初始化裁剪框居中
  cropSize.value = containerSize * 0.7
  cropX.value = (containerSize - cropSize.value) / 2
  cropY.value = (containerSize - cropSize.value) / 2
  
  console.log('图片信息初始化完成')
}

const handleEditProfile = () => {
  editing.value = true
  loadUserInfo()
}

const handleAvatarSelect = async (event) => {
  const file = event.target.files[0]
  if (!file) return
  
  event.target.value = ''
  
  if (!file.type.startsWith('image/')) {
    alert('请选择图片文件')
    return
  }
  
  if (file.size > 5 * 1024 * 1024) {
    alert('图片大小不能超过5MB')
    return
  }
  
  avatarFile.value = file
  const reader = new FileReader()
  reader.onload = async (e) => {
    avatarPreview.value = e.target.result
    showCropper.value = true
    
    // 等待 DOM 更新
    await nextTick()
    
    // 等待图片加载后初始化
    const img = new Image()
    img.onload = () => {
      // 确保图片完全加载后再初始化
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        initImageInfo(img)
      }
    }
    img.onerror = () => {
      alert('图片加载失败')
    }
    img.src = e.target.result
  }
  reader.onerror = () => {
    alert('读取图片文件失败')
  }
  reader.readAsDataURL(file)
}

// 拖拽裁剪框
const handleCropDragStart = (e) => {
  e.stopPropagation()
  isDraggingCrop.value = true
  dragStartX.value = e.clientX
  dragStartY.value = e.clientY
  
  const startCropX = cropX.value
  const startCropY = cropY.value
  
  const handleMove = (e) => {
    if (!isDraggingCrop.value) return
    const deltaX = e.clientX - dragStartX.value
    const deltaY = e.clientY - dragStartY.value
    const containerSize = 400
    
    cropX.value = Math.max(0, Math.min(containerSize - cropSize.value, startCropX + deltaX))
    cropY.value = Math.max(0, Math.min(containerSize - cropSize.value, startCropY + deltaY))
  }
  
  const handleEnd = () => {
    isDraggingCrop.value = false
    document.removeEventListener('mousemove', handleMove)
    document.removeEventListener('mouseup', handleEnd)
  }
  
  document.addEventListener('mousemove', handleMove)
  document.addEventListener('mouseup', handleEnd)
}

// 调整裁剪框大小
const handleResizeStart = (e, direction) => {
  e.stopPropagation()
  const startX = e.clientX
  const startY = e.clientY
  const startCropX = cropX.value
  const startCropY = cropY.value
  const startSize = cropSize.value
  const containerSize = 400
  
  const handleMove = (e) => {
    const deltaX = e.clientX - startX
    const deltaY = e.clientY - startY
    let newSize = startSize
    let newX = startCropX
    let newY = startCropY
    
    if (direction === 'se') {
      newSize = Math.max(100, Math.min(containerSize, startSize + Math.max(deltaX, deltaY)))
    } else if (direction === 'sw') {
      newSize = Math.max(100, Math.min(containerSize, startSize + Math.max(-deltaX, deltaY)))
      newX = Math.max(0, startCropX + (startSize - newSize))
    } else if (direction === 'ne') {
      newSize = Math.max(100, Math.min(containerSize, startSize + Math.max(deltaX, -deltaY)))
      newY = Math.max(0, startCropY + (startSize - newSize))
    } else if (direction === 'nw') {
      newSize = Math.max(100, Math.min(containerSize, startSize + Math.max(-deltaX, -deltaY)))
      newX = Math.max(0, startCropX + (startSize - newSize))
      newY = Math.max(0, startCropY + (startSize - newSize))
    }
    
    cropSize.value = newSize
    cropX.value = newX
    cropY.value = newY
  }
  
  const handleEnd = () => {
    document.removeEventListener('mousemove', handleMove)
    document.removeEventListener('mouseup', handleEnd)
  }
  
  document.addEventListener('mousemove', handleMove)
  document.addEventListener('mouseup', handleEnd)
}

const handleCrop = () => {
  if (!avatarPreview.value || !imageInfo.value.width) {
    alert('请先选择图片')
    return
  }
  
  uploading.value = true
  
  const img = new Image()
  img.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 200
    canvas.height = 200
    const ctx = canvas.getContext('2d')
    
    const containerSize = 400
    const { scale, offsetX, offsetY, width: imgWidth, height: imgHeight } = imageInfo.value
    
    // 裁剪框中心在容器中的位置
    const cropCenterX = cropX.value + cropSize.value / 2
    const cropCenterY = cropY.value + cropSize.value / 2
    const radius = cropSize.value / 2
    
    // 转换为原图坐标
    const sourceX = (cropCenterX - offsetX - radius) / scale
    const sourceY = (cropCenterY - offsetY - radius) / scale
    const sourceSize = (radius * 2) / scale
    
    // 确保不超出图片边界
    const sx = Math.max(0, Math.min(imgWidth - sourceSize, sourceX))
    const sy = Math.max(0, Math.min(imgHeight - sourceSize, sourceY))
    const sw = Math.min(sourceSize, imgWidth - sx)
    const sh = Math.min(sourceSize, imgHeight - sy)
    
    // 创建圆形裁剪
    ctx.save()
    ctx.beginPath()
    ctx.arc(100, 100, 100, 0, Math.PI * 2)
    ctx.clip()
    
    // 绘制图片
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 200, 200)
    ctx.restore()
    
    // 上传
    canvas.toBlob(async (blob) => {
      if (!blob) {
        alert('生成图片失败')
        uploading.value = false
        return
      }
      
      const formData = new FormData()
      formData.append('file', blob, 'avatar.png')
      
      try {
        const uploadResponse = await fetch(`${API_BASE_URL}/api/files/upload`, {
          method: 'POST',
          body: formData
        })
        
        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json()
          if (uploadData.url) {
            editForm.value.avatar = uploadData.url
            showCropper.value = false
            avatarFile.value = null
            avatarPreview.value = null
            
            // 保存头像
            try {
              const saveResponse = await fetch(`${API_BASE_URL}/api/users/me`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  ...getAuthHeader()
                },
                body: JSON.stringify({
                  nickname: user.value?.nickname || null,
                  avatar: uploadData.url,
                  bio: null
                })
              })
              
              if (saveResponse.ok) {
                const updatedUser = await saveResponse.json()
                setUser({
                  id: updatedUser.id,
                  username: updatedUser.username,
                  nickname: updatedUser.nickname,
                  role: updatedUser.role,
                  email: updatedUser.email,
                  avatar: updatedUser.avatar,
                  bio: updatedUser.bio
                })
                alert('头像上传并保存成功！')
              } else {
                alert('头像上传成功，但保存失败')
              }
            } catch (error) {
              console.error('保存头像失败:', error)
              alert('头像上传成功，但保存失败')
            }
          } else {
            alert(uploadData.error || '上传失败')
          }
        } else {
          const errorData = await uploadResponse.json().catch(() => ({}))
          alert(errorData.error || '上传失败')
        }
      } catch (error) {
        console.error('上传失败:', error)
        alert('上传失败: ' + (error.message || '网络错误'))
      } finally {
        uploading.value = false
      }
    }, 'image/png', 0.95)
  }
  
  img.onerror = () => {
    alert('加载图片失败')
    uploading.value = false
  }
  
  img.src = avatarPreview.value
}

const handleCancelCrop = () => {
  showCropper.value = false
  avatarFile.value = null
  avatarPreview.value = null
  cropX.value = 100
  cropY.value = 100
  cropSize.value = 200
  imageInfo.value = { width: 0, height: 0, scale: 1, offsetX: 0, offsetY: 0 }
}

const handleSaveProfile = async () => {
  try {
    // 邮箱不允许修改，不包含在请求中
    const requestBody = {
      nickname: editForm.value.nickname || null,
      avatar: editForm.value.avatar || null,
      bio: editForm.value.bio || null
    }
    
    const response = await fetch(`${API_BASE_URL}/api/users/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(requestBody)
    })
    
    if (response.ok) {
      const updatedUser = await response.json()
      // 更新本地用户信息，确保头像URL正确
      const userData = {
        id: updatedUser.id,
        username: updatedUser.username,
        nickname: updatedUser.nickname,
        role: updatedUser.role,
        email: updatedUser.email,
        avatar: updatedUser.avatar,
        bio: updatedUser.bio
      }
      setUser(userData)
      alert('个人信息已更新')
      editing.value = false
    } else {
      const errorData = await response.json().catch(() => ({}))
      alert(errorData.message || '更新失败')
    }
  } catch (error) {
    console.error('更新个人信息失败:', error)
    alert('更新失败，请稍后再试')
  }
}

const handleCancelEdit = () => {
  editing.value = false
  loadUserInfo()
}

const currentPage = ref(0)
const totalPages = ref(0)

const loadUserPosts = async () => {
  loading.value = true
  try {
    const response = await fetch(`${API_BASE_URL}/api/posts/my?page=${currentPage.value}&size=10`, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    
    if (response.ok) {
      const data = await response.json()
      userPosts.value = data.content.map(post => ({
        id: post.id,
        title: post.title,
        views: post.views || 0,
        createdAt: post.createdAt,
        status: 'published' // TODO: 从后端获取实际状态
      }))
      
        totalPages.value = data.totalPages || 0
        stats.value.totalPosts = data.totalElements
        stats.value.totalViews = userPosts.value.reduce((sum, p) => sum + p.views, 0)
    }
  } catch (error) {
    console.error('加载用户文档失败:', error)
  } finally {
    loading.value = false
  }
}

const loadStats = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/users/me/stats`, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    if (response.ok) {
      const data = await response.json()
      stats.value.totalLikes = data.totalLikes ?? 0
    }
  } catch (error) {
    console.error('加载用户统计信息失败:', error)
  }
}

const handleDeletePost = async (postId) => {
  if (!confirm('确定要删除这篇文档吗？此操作不可恢复。')) {
    return
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/posts/${postId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    })
    
    if (response.ok) {
      alert('文档已删除')
      await loadUserPosts() // 重新加载列表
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
  <div class="profile">
    <div class="profile-header">
      <div class="profile-avatar">
        <img v-if="user?.avatar" 
             :src="user.avatar.startsWith('http') ? user.avatar : `${API_BASE_URL}${user.avatar}`" 
             :alt="user?.nickname"
             @error="user.avatar = null" />
        <span v-else>{{ user?.nickname?.[0] || 'U' }}</span>
      </div>
      <div class="profile-info">
        <div v-if="!editing">
          <h1>{{ user?.nickname || '用户' }}</h1>
          <p class="profile-username">@{{ user?.username }}</p>
          <p class="profile-email" v-if="user?.email">{{ user.email }}</p>
          <p class="profile-bio">{{ user?.bio || '作者太懒了，什么也没写' }}</p>
          <button class="btn-edit-profile" @click="handleEditProfile">编辑资料</button>
        </div>
        <div v-else class="edit-profile-form">
          <div class="form-group">
            <label>昵称</label>
            <input v-model="editForm.nickname" type="text" class="form-input" />
          </div>
          <div class="form-group">
            <label>邮箱</label>
            <p class="form-hint" style="margin-top: 0.5rem; font-size: 0.875rem; color: #6b7280;">
              邮箱在注册时确定，无法修改
            </p>
          </div>
          <div class="form-group">
            <label>头像</label>
            <div class="avatar-upload">
              <input
                type="file"
                accept="image/*"
                @change="handleAvatarSelect"
                class="file-input"
                id="avatar-input"
              />
              <label for="avatar-input" class="btn-upload">选择图片</label>
              <p class="form-hint" style="margin-top: 0.5rem; font-size: 0.875rem; color: #6b7280;">
                点击选择图片，然后进行圆形裁剪
              </p>
            </div>
          </div>
          <div class="form-group">
            <label>个人简介</label>
            <textarea 
              v-model="editForm.bio" 
              class="form-textarea" 
              rows="4"
              placeholder="介绍一下自己吧..."
              maxlength="500"
            ></textarea>
            <p class="form-hint" style="margin-top: 0.5rem; font-size: 0.875rem; color: #6b7280;">
              {{ editForm.bio.length }}/500 字符
            </p>
          </div>
          <div class="form-actions">
            <button class="btn-save" @click="handleSaveProfile">保存</button>
            <button class="btn-cancel" @click="handleCancelEdit">取消</button>
          </div>
        </div>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-value">{{ stats.totalPosts }}</div>
        <div class="stat-label">文档数</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ stats.totalViews }}</div>
        <div class="stat-label">总浏览</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ stats.totalLikes }}</div>
        <div class="stat-label">获赞数</div>
      </div>
    </div>

    <div class="my-posts">
      <div class="section-header">
        <h2>我的文档</h2>
        <router-link to="/posts/edit" class="btn-create">+ 新建文档</router-link>
      </div>

      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="userPosts.length === 0" class="empty-state">
        <p>还没有创建文档</p>
        <router-link to="/posts/edit" class="btn-create">创建第一个文档</router-link>
      </div>
      <div v-else>
        <div class="posts-list">
        <article
          v-for="post in userPosts"
          :key="post.id"
          class="post-item"
          @click="router.push(`/posts/${post.id}`)"
        >
          <div class="post-item-content">
            <h3 class="post-item-title">{{ post.title }}</h3>
            <div class="post-item-meta">
              <span class="post-date">{{ post.createdAt }}</span>
              <span class="post-views">👁 {{ post.views }}</span>
              <span :class="['post-status', post.status]">
                {{ post.status === 'published' ? '已发布' : '草稿' }}
              </span>
            </div>
          </div>
          <div class="post-item-actions">
            <button
              class="btn-edit-small"
              @click.stop="router.push(`/posts/edit/${post.id}`)"
            >
              编辑
            </button>
            <button
              class="btn-delete-small"
              @click.stop="handleDeletePost(post.id)"
            >
              删除
            </button>
          </div>
        </article>
        </div>
        
        <!-- 分页 -->
        <div v-if="totalPages > 1" class="pagination">
          <button 
            :disabled="currentPage === 0"
            @click="currentPage--; loadUserPosts()"
            class="page-btn"
          >
            上一页
          </button>
          <span class="page-info">第 {{ currentPage + 1 }} / {{ totalPages }} 页</span>
          <button 
            :disabled="currentPage >= totalPages - 1"
            @click="currentPage++; loadUserPosts()"
            class="page-btn"
          >
            下一页
          </button>
        </div>
      </div>
    </div>
    
    <!-- 图片裁剪弹窗 -->
    <div v-if="showCropper" class="cropper-modal" @click.self="handleCancelCrop">
      <div class="cropper-container">
        <div class="cropper-header">
          <h3>裁剪头像</h3>
          <button class="btn-close" @click="handleCancelCrop">×</button>
        </div>
        <div class="cropper-hint">
          <p>💡 使用提示：</p>
          <ul>
            <li>图片已居中显示，保持原比例</li>
            <li>拖拽圆形裁剪框可以移动裁剪区域</li>
            <li>拖拽四角控制点可以调整圆形裁剪区域大小</li>
          </ul>
        </div>
        <div class="cropper-content-wrapper">
          <div class="cropper-content">
            <div class="cropper-wrapper">
              <img
                v-if="avatarPreview && imageInfo.width"
                :src="avatarPreview"
                class="cropper-image"
                :style="{
                  width: imageInfo.width + 'px',
                  height: imageInfo.height + 'px',
                  transform: `translate(${imageInfo.offsetX}px, ${imageInfo.offsetY}px) scale(${imageInfo.scale})`,
                  transformOrigin: '0 0'
                }"
                alt="裁剪图片"
                @load="(e) => {
                  if (!imageInfo.width || imageInfo.width === 0) {
                    initImageInfo(e.target)
                  }
                }"
              />
              <div class="crop-overlay">
                <!-- 遮罩层 -->
                <div class="crop-mask"
                     :style="{
                       '--crop-x': (cropX + cropSize / 2) + 'px',
                       '--crop-y': (cropY + cropSize / 2) + 'px',
                       '--crop-radius': (cropSize / 2) + 'px'
                     }"></div>
                <!-- 裁剪框 -->
                <div class="crop-circle"
                     :style="{
                       left: cropX + 'px',
                       top: cropY + 'px',
                       width: cropSize + 'px',
                       height: cropSize + 'px'
                     }">
                  <div class="crop-circle-drag" @mousedown.stop="handleCropDragStart"></div>
                  <div class="crop-handle crop-handle-nw" @mousedown.stop="handleResizeStart($event, 'nw')"></div>
                  <div class="crop-handle crop-handle-ne" @mousedown.stop="handleResizeStart($event, 'ne')"></div>
                  <div class="crop-handle crop-handle-sw" @mousedown.stop="handleResizeStart($event, 'sw')"></div>
                  <div class="crop-handle crop-handle-se" @mousedown.stop="handleResizeStart($event, 'se')"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="cropper-actions">
          <button class="btn-cancel" @click="handleCancelCrop" :disabled="uploading">取消</button>
          <button class="btn-confirm" @click="handleCrop" :disabled="uploading">
            {{ uploading ? '上传中...' : '确认' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.profile {
  max-width: 100%;
}

.profile-header {
  background: white;
  border-radius: 16px;
  padding: 2rem;
  margin-bottom: 2rem;
  display: flex;
  align-items: center;
  gap: 2rem;
  border: 1px solid #e5e7eb;
}

.profile-avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
  font-weight: 700;
  flex-shrink: 0;
  overflow: hidden;
}

.profile-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-info h1 {
  font-size: 2rem;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 0.5rem;
}

.profile-username {
  color: #6b7280;
  margin-bottom: 0.25rem;
}

.profile-email {
  color: #9ca3af;
  font-size: 0.875rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  background: white;
  border-radius: 16px;
  padding: 1.5rem;
  text-align: center;
  border: 1px solid #e5e7eb;
}

.stat-value {
  font-size: 2.5rem;
  font-weight: 700;
  color: #6366f1;
  margin-bottom: 0.5rem;
}

.stat-label {
  color: #6b7280;
  font-size: 0.875rem;
}

.my-posts {
  background: white;
  border-radius: 16px;
  padding: 2rem;
  border: 1px solid #e5e7eb;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #e5e7eb;
}

.section-header h2 {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1f2937;
}

.btn-create {
  padding: 0.5rem 1rem;
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
  color: white;
  border: none;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 500;
  cursor: pointer;
  transition: transform 0.2s ease;
}

.btn-create:hover {
  transform: translateY(-1px);
}

.loading,
.empty-state {
  text-align: center;
  padding: 3rem;
  color: #6b7280;
}

.empty-state {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  align-items: center;
}

.posts-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.post-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.post-item:hover {
  border-color: #6366f1;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.post-item-content {
  flex: 1;
}

.post-item-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 0.75rem;
}

.post-item-meta {
  display: flex;
  gap: 1rem;
  font-size: 0.875rem;
  color: #6b7280;
  flex-wrap: wrap;
}

.post-status {
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
}

.post-status.published {
  background: #d1fae5;
  color: #065f46;
}

.post-status.draft {
  background: #fef3c7;
  color: #92400e;
}

.btn-edit-small {
  padding: 0.5rem 1rem;
  background: #f3f4f6;
  color: #374151;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.2s ease;
}

.btn-edit-small:hover {
  background: #e5e7eb;
}

.post-item-actions {
  display: flex;
  gap: 0.5rem;
}

.btn-delete-small {
  padding: 0.5rem 1rem;
  background: #fee2e2;
  color: #dc2626;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.2s ease;
}

.btn-delete-small:hover {
  background: #fecaca;
}

.btn-edit-profile {
  margin-top: 1rem;
  padding: 0.5rem 1rem;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.2s ease;
}

.btn-edit-profile:hover {
  background: #4f46e5;
}

.edit-profile-form {
  width: 100%;
}

.edit-profile-form .form-group {
  margin-bottom: 1rem;
}

.edit-profile-form label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
  color: #374151;
}

.form-input {
  width: 100%;
  padding: 0.5rem;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.2s ease;
}

.form-input:focus {
  outline: none;
  border-color: #6366f1;
}

.form-input:disabled {
  background: #f3f4f6;
  color: #6b7280;
  cursor: not-allowed;
}

.form-textarea {
  width: 100%;
  padding: 0.5rem;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 1rem;
  font-family: inherit;
  resize: vertical;
  transition: border-color 0.2s ease;
}

.form-textarea:focus {
  outline: none;
  border-color: #6366f1;
}

.profile-bio {
  margin: 0.5rem 0 1rem 0;
  color: #6b7280;
  font-size: 0.875rem;
  line-height: 1.5;
  max-width: 500px;
}

.form-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 1rem;
}

.btn-save {
  padding: 0.5rem 1rem;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
}

.btn-save:hover {
  background: #4f46e5;
}

.btn-cancel {
  padding: 0.5rem 1rem;
  background: #f3f4f6;
  color: #374151;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
}

.btn-cancel:hover {
  background: #e5e7eb;
}

.avatar-upload {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.file-input {
  display: none;
}

.btn-upload {
  padding: 0.5rem 1rem;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.2s ease;
}

.btn-upload:hover {
  background: #4f46e5;
}

.cropper-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.75); /* 适中的不透明度，既能遮挡背景又不会太暗 */
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.cropper-container {
  background: white;
  border-radius: 16px;
  padding: 1.5rem;
  max-width: 600px;
  width: 90%;
  max-height: 90vh;
  overflow: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.1); /* 增强阴影和边框，让模态框更突出 */
  border: 2px solid rgba(255, 255, 255, 0.2); /* 添加白色边框，增加层次感 */
}

.cropper-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #e5e7eb;
}

.cropper-header h3 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
}

.cropper-hint {
  padding: 0.75rem 1rem;
  background: #f3f4f6;
  border-radius: 8px;
  margin-bottom: 1rem;
  font-size: 0.875rem;
  color: #6b7280;
  line-height: 1.6;
}

.cropper-hint p {
  margin: 0 0 0.5rem 0;
  font-weight: 600;
}

.cropper-hint ul {
  margin: 0;
  padding-left: 1.25rem;
  list-style: disc;
}

.cropper-hint li {
  margin-bottom: 0.25rem;
}

.btn-close {
  background: none;
  border: none;
  font-size: 2rem;
  cursor: pointer;
  color: #6b7280;
  line-height: 1;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-close:hover {
  color: #374151;
}

.cropper-content-wrapper {
  margin: 1rem 0;
}

.cropper-content {
  position: relative;
  width: 100%;
  height: 400px;
  overflow: hidden;
  background: #1f2937;
  border-radius: 8px;
  border: 2px solid #374151;
  isolation: isolate; /* 创建新的层叠上下文，防止背景内容显示 */
}

.cropper-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.cropper-image {
  position: absolute;
  top: 0;
  left: 0;
  max-width: none;
  width: auto;
  height: auto;
  user-select: none;
  pointer-events: none;
  display: block !important;
  will-change: transform;
  visibility: visible !important;
  opacity: 1 !important;
  z-index: 1;
}

.crop-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  z-index: 2;
}

.crop-mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.75);
  pointer-events: none;
  /* 使用 clip-path 让圆形区域透明 */
  clip-path: circle(var(--crop-radius, 100px) at var(--crop-x, 200px) var(--crop-y, 200px));
  -webkit-clip-path: circle(var(--crop-radius, 100px) at var(--crop-x, 200px) var(--crop-y, 200px));
  z-index: 2;
  /* 如果 clip-path 不支持，使用 mask-image 作为后备 */
  mask-image: radial-gradient(
    circle at var(--crop-x, 200px) var(--crop-y, 200px),
    transparent var(--crop-radius, 100px),
    black calc(var(--crop-radius, 100px) + 1px)
  );
  -webkit-mask-image: radial-gradient(
    circle at var(--crop-x, 200px) var(--crop-y, 200px),
    transparent var(--crop-radius, 100px),
    black calc(var(--crop-radius, 100px) + 1px)
  );
}

.crop-circle {
  position: absolute;
  border: 4px solid #ffffff;
  border-radius: 50%;
  pointer-events: all;
  cursor: move;
  background: transparent;
  z-index: 3;
  box-shadow: 0 0 0 2px #6366f1, 0 0 0 4px rgba(99, 102, 241, 0.3);
}

.crop-circle::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: calc(100% - 6px);
  height: calc(100% - 6px);
  border-radius: 50%;
  background: transparent;
  pointer-events: none;
}

.crop-circle-drag {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  cursor: move;
  border-radius: 50%;
}

.crop-handle {
  position: absolute;
  width: 16px;
  height: 16px;
  background: #ffffff;
  border: 3px solid #6366f1;
  border-radius: 50%;
  pointer-events: all;
  z-index: 11;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.crop-handle-nw {
  top: -8px;
  left: -8px;
  cursor: nwse-resize;
}

.crop-handle-ne {
  top: -8px;
  right: -8px;
  cursor: nesw-resize;
}

.crop-handle-sw {
  bottom: -8px;
  left: -8px;
  cursor: nesw-resize;
}

.crop-handle-se {
  bottom: -8px;
  right: -8px;
  cursor: nwse-resize;
}

/* 旧的 cropperjs 样式已删除，使用自定义样式 */

.cropper-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #e5e7eb;
}

.btn-confirm {
  padding: 0.5rem 1rem;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
}

.btn-confirm:hover:not(:disabled) {
  background: #4f46e5;
}

.btn-confirm:disabled,
.btn-cancel:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .profile-header {
    flex-direction: column;
    text-align: center;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .section-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .post-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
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

