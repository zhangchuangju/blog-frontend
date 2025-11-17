<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const route = useRoute()
const router = useRouter()
const auth = useAuth()
const { isAuthenticated, isGuestMode, getAuthHeader } = auth
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

const isEdit = ref(false)
const loading = ref(false)
const saving = ref(false)

const form = ref({
  title: '',
  category: '前端',
  summary: '',
  content: '',
  tags: ''
})


const categories = ['前端', '后端', '数据库', '运维', '其他']

onMounted(async () => {
  if (!isAuthenticated.value || isGuestMode.value) {
    if (isGuestMode.value) {
      alert('游客模式无法创建文章，请先登录')
    }
    router.push('/login')
    return
  }
  
  // 确保创建新文档时所有字段都是空的
  form.value = {
    title: '',
    category: '前端',
    summary: '',
    content: '',
    tags: ''
  }
  
  const postId = route.params.id
  if (postId) {
    isEdit.value = true
    loading.value = true
    try {
      const response = await fetch(`${API_BASE_URL}/api/posts/${postId}`, {
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        console.log('加载的文档数据:', data) // 调试信息
        
        // 确保tags是字符串格式
        let tagsStr = ''
        if (data.tags && Array.isArray(data.tags) && data.tags.length > 0) {
          tagsStr = data.tags.filter(t => t && t.trim()).join(',')
        } else if (typeof data.tags === 'string' && data.tags.trim()) {
          tagsStr = data.tags.trim()
        }
        
        form.value.title = data.title || ''
        form.value.category = data.category || '前端'
        form.value.summary = data.summary || ''
        form.value.content = data.content || ''
        form.value.tags = tagsStr
        
        console.log('设置后的form.tags:', form.value.tags) // 调试信息
      }
    } catch (error) {
      console.error('加载文档失败:', error)
    } finally {
      loading.value = false
    }
  }
})

const handleSave = async () => {
  if (!form.value.title.trim() || !form.value.content.trim()) {
    alert('请填写标题和内容')
    return
  }

  saving.value = true
  try {
    const url = isEdit.value 
      ? `${API_BASE_URL}/api/posts/${route.params.id}`
      : `${API_BASE_URL}/api/posts`
    
    const method = isEdit.value ? 'PUT' : 'POST'
    
    const requestBody = {
      title: form.value.title,
      category: form.value.category,
      summary: form.value.summary,
      content: form.value.content,
      tags: form.value.tags
    }
    
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.message || '保存失败')
    }

    const data = await response.json()
    
    // 如果是新建，自动发布
    if (!isEdit.value) {
      await fetch(`${API_BASE_URL}/api/posts/${data.id}/publish`, {
        method: 'POST',
        headers: getAuthHeader()
      })
    }
    
    router.push(`/posts/${data.id}`)
  } catch (error) {
    alert(error instanceof Error ? error.message : '保存失败，请稍后再试')
  } finally {
    saving.value = false
  }
}

const handleCancel = () => {
  router.back()
}
</script>

<template>
  <div class="post-edit">
    <div class="edit-header">
      <h1>{{ isEdit ? '编辑文档' : '创建文档' }}</h1>
      <div class="edit-actions">
        <button class="btn-cancel" @click="handleCancel">取消</button>
        <button class="btn-save" @click="handleSave" :disabled="saving">
          {{ saving ? '保存中...' : '保存' }}
        </button>
      </div>
    </div>

    <div class="edit-form">
      <div class="form-group">
        <label>标题 <span class="required">*</span></label>
        <input
          v-model="form.title"
          type="text"
          placeholder="请输入文档标题"
          class="form-input"
          required
        />
      </div>

      <div class="form-row">
        <div class="form-group">
          <label>分类</label>
          <select v-model="form.category" class="form-select">
            <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
          </select>
        </div>

        <div class="form-group">
          <label>标签</label>
          <input
            v-model="form.tags"
            type="text"
            placeholder="用逗号分隔，如：Vue,前端,JavaScript"
            class="form-input"
            autocomplete="off"
            id="tags-input"
          />
          <p class="form-hint" style="margin-top: 0.5rem; font-size: 0.875rem; color: #6b7280;">
            当前标签：{{ form.tags || '（无）' }}
          </p>
        </div>
      </div>

      <div class="form-group">
        <label>摘要</label>
        <textarea
          v-model="form.summary"
          placeholder="简要描述文档内容..."
          class="form-textarea"
          rows="3"
        ></textarea>
      </div>

      <div class="form-group">
        <label>内容 <span class="required">*</span></label>
        <textarea
          v-model="form.content"
          placeholder="支持Markdown格式..."
          class="form-textarea content-editor"
          rows="20"
          required
        ></textarea>
        <p class="form-hint">支持Markdown格式，可以使用 # 标题、**粗体**、`代码` 等</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.post-edit {
  max-width: 900px;
  margin: 0 auto;
}

.edit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  padding-bottom: 1rem;
  border-bottom: 2px solid #e5e7eb;
}

.edit-header h1 {
  font-size: 2rem;
  font-weight: 700;
  color: #1f2937;
}

.edit-actions {
  display: flex;
  gap: 1rem;
}

.btn-cancel,
.btn-save {
  padding: 0.75rem 1.5rem;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.btn-cancel {
  background: #f3f4f6;
  color: #374151;
}

.btn-cancel:hover {
  background: #e5e7eb;
}

.btn-save {
  background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
  color: white;
}

.btn-save:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4);
}

.btn-save:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.edit-form {
  background: white;
  border-radius: 16px;
  padding: 2rem;
  border: 1px solid #e5e7eb;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
  color: #374151;
}

.required {
  color: #ef4444;
}

.form-input,
.form-select,
.form-textarea {
  width: 100%;
  padding: 0.75rem;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.2s ease;
  font-family: inherit;
}

.form-input:focus,
.form-select:focus,
.form-textarea:focus {
  outline: none;
  border-color: #6366f1;
}

.form-textarea {
  resize: vertical;
  line-height: 1.6;
}

.content-editor {
  font-family: 'Courier New', monospace;
  font-size: 0.95rem;
}

.form-hint {
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: #6b7280;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 1.5rem;
}

@media (max-width: 768px) {
  .edit-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .edit-actions {
    width: 100%;
  }

  .btn-cancel,
  .btn-save {
    flex: 1;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .edit-form {
    padding: 1.5rem;
  }
}
</style>

