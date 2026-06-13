<template>
  <div class="ensemble-detail-page">
    <div class="page-header">
      <div class="container">
        <el-button text @click="router.back()" style="color: white; margin-bottom: 12px">
          <el-icon><ArrowLeft /></el-icon> 返回
        </el-button>
        <h1>{{ ensemble.title }}</h1>
        <div class="header-meta">
          <span class="badge" :class="statusBadge(ensemble.status)">{{ statusText(ensemble.status) }}</span>
          <span v-if="ensemble.creator">发起人：{{ ensemble.creator.username }}</span>
          <span>{{ formatDate(ensemble.createdAt) }}</span>
        </div>
      </div>
    </div>

    <div class="container" v-if="ensemble.id">
      <div class="detail-grid">
        <div class="left-col">
          <div class="card mb-20">
            <h3><el-icon><MusicNote /></el-icon> 曲目信息</h3>
            <div class="info-list">
              <div class="info-item">
                <span class="info-label">主曲目</span>
                <span class="info-value">{{ ensemble.mainPiece }}</span>
              </div>
              <div class="info-item" v-if="ensemble.creatorPart">
                <span class="info-label">发起人声部</span>
                <span class="info-value">{{ ensemble.creatorPart }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">缺少声部</span>
                <span class="info-value">
                  <span v-if="ensemble.missingParts?.length" class="parts-list">
                    <el-tag v-for="p in ensemble.missingParts" :key="p" type="warning" size="small" style="margin-right:6px">{{ p }}</el-tag>
                  </span>
                  <span v-else class="text-muted">全部已满</span>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">要求水平</span>
                <span class="info-value">
                  <span class="badge badge-primary">{{ ensemble.requiredLevel }}</span>
                </span>
              </div>
            </div>
          </div>

          <div class="card mb-20">
            <h3><el-icon><Clock /></el-icon> 排练安排</h3>
            <div class="info-list">
              <div class="info-item">
                <span class="info-label">排练时间</span>
                <span class="info-value">{{ ensemble.rehearsalTime }}</span>
              </div>
              <div class="info-item" v-if="ensemble.location">
                <span class="info-label">排练地点</span>
                <span class="info-value">{{ ensemble.location }}</span>
              </div>
            </div>
          </div>

          <div class="card mb-20" v-if="ensemble.description">
            <h3><el-icon><Document /></el-icon> 详细说明</h3>
            <p class="description">{{ ensemble.description }}</p>
          </div>

          <div class="card mb-20" v-if="isCreator">
            <h3><el-icon><UserFilled /></el-icon> 申请管理</h3>
            <div v-if="pendingApplications.length" class="applications-list">
              <div v-for="app in pendingApplications" :key="app.applicantId" class="application-item">
                <div class="app-user" v-if="app.applicant">
                  <img :src="app.applicant.avatar" class="avatar-sm" alt="" />
                  <div>
                    <div class="app-username">{{ app.applicant.username }}</div>
                    <div class="app-meta">申请声部：{{ app.part }} · 水平：{{ app.applicant.skillLevel || '未知' }}</div>
                  </div>
                </div>
                <div class="app-message" v-if="app.message">{{ app.message }}</div>
                <div class="app-actions">
                  <el-button type="success" size="small" @click="handleApply(app.applicantId, 'approved')">通过</el-button>
                  <el-button type="danger" size="small" @click="handleApply(app.applicantId, 'rejected')">拒绝</el-button>
                </div>
              </div>
            </div>
            <div v-else class="text-muted" style="padding:10px 0">暂无待处理的申请</div>
          </div>

          <div class="card mb-20" v-if="approvedApplications.length">
            <h3><el-icon><UserFilled /></el-icon> 已加入成员</h3>
            <div class="members-list">
              <div class="member-item" v-if="ensemble.creatorPart">
                <span class="badge badge-primary" style="margin-right:8px">{{ ensemble.creatorPart }}</span>
                <span v-if="ensemble.creator">{{ ensemble.creator.username }}</span>
                <span class="text-muted">（发起人）</span>
              </div>
              <div class="member-item" v-for="app in approvedApplications" :key="app.applicantId">
                <span class="badge badge-success" style="margin-right:8px">{{ app.part }}</span>
                <span v-if="app.applicant">{{ app.applicant.username }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="right-col">
          <div class="card" v-if="canApply">
            <h3><el-icon><Edit /></el-icon> 申请加入</h3>
            <el-form :model="applyForm" label-width="90px">
              <el-form-item label="申请声部" required>
                <el-select v-model="applyForm.part" placeholder="选择声部" style="width: 100%">
                  <el-option v-for="p in ensemble.missingParts" :key="p" :label="p" :value="p" />
                </el-select>
              </el-form-item>
              <el-form-item label="你的乐器">
                <el-input v-model="applyForm.instrument" placeholder="你使用的乐器" />
              </el-form-item>
              <el-form-item label="申请留言">
                <el-input v-model="applyForm.message" type="textarea" :rows="3" placeholder="介绍一下自己，为什么想加入..." />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" :loading="submitting" @click="submitApply">提交申请</el-button>
              </el-form-item>
            </el-form>
          </div>

          <div class="card" v-else-if="ensemble.status === 'full' && !isCreator">
            <div class="text-center" style="padding:20px 0">
              <el-icon :size="48" style="color:var(--success-color)"><SuccessFilled /></el-icon>
              <p style="margin-top:12px;color:var(--text-secondary)">该合奏已满员</p>
            </div>
          </div>

          <div class="card" v-else-if="ensemble.status === 'closed'">
            <div class="text-center" style="padding:20px 0">
              <el-icon :size="48" style="color:var(--text-secondary)"><CircleClose /></el-icon>
              <p style="margin-top:12px;color:var(--text-secondary)">该合奏已结束</p>
            </div>
          </div>

          <div class="card" v-else-if="!userStore.isLoggedIn">
            <div class="text-center" style="padding:20px 0">
              <p style="color:var(--text-secondary);margin-bottom:12px">登录后即可申请加入</p>
              <el-button type="primary" @click="requireLogin()">立即登录</el-button>
            </div>
          </div>

          <div class="card" v-else-if="isCreator">
            <h3><el-icon><Setting /></el-icon> 管理操作</h3>
            <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">
              <el-button v-if="ensemble.status === 'recruiting'" @click="changeStatus('full')" style="width:100%">标记为满员</el-button>
              <el-button v-if="ensemble.status === 'full'" @click="changeStatus('recruiting')" style="width:100%">重新开放招募</el-button>
              <el-button v-if="ensemble.status !== 'closed'" type="danger" plain @click="changeStatus('closed')" style="width:100%">结束合奏</el-button>
            </div>
          </div>

          <div class="card" v-if="hasApplied">
            <div class="text-center" style="padding:20px 0">
              <el-icon :size="36" style="color:var(--primary-color)"><Clock /></el-icon>
              <p style="margin-top:8px;color:var(--text-secondary)">你已经提交了申请，等待发起人审核</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, inject } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '../stores/user'
import { ensembleApi } from '../api'
import { ElMessage } from 'element-plus'
import {
  ArrowLeft, MusicNote, Clock, Document, UserFilled, Edit, Setting,
  SuccessFilled, CircleClose
} from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const requireLogin = inject('requireLogin', () => router.push('/login'))

const ensemble = ref({})
const submitting = ref(false)

const applyForm = reactive({
  part: '',
  instrument: '',
  message: ''
})

const isCreator = computed(() => {
  return userStore.isLoggedIn && ensemble.value.creatorId === userStore.userId
})

const hasApplied = computed(() => {
  if (!userStore.isLoggedIn || isCreator.value) return false
  return (ensemble.value.applications || []).some(
    app => app.applicantId === userStore.userId && app.status !== 'rejected'
  )
})

const canApply = computed(() => {
  return userStore.isLoggedIn &&
    !isCreator.value &&
    !hasApplied.value &&
    ensemble.value.status === 'recruiting' &&
    ensemble.value.missingParts?.length > 0
})

const pendingApplications = computed(() => {
  return (ensemble.value.applications || []).filter(a => a.status === 'pending')
})

const approvedApplications = computed(() => {
  return (ensemble.value.applications || []).filter(a => a.status === 'approved')
})

const statusText = (s) => {
  const map = { recruiting: '招募中', full: '已满员', closed: '已结束' }
  return map[s] || s
}

const statusBadge = (s) => {
  const map = { recruiting: 'badge-primary', full: 'badge-success', closed: 'badge-danger' }
  return map[s] || 'badge-primary'
}

const formatDate = (d) => {
  if (!d) return ''
  return new Date(d).toLocaleDateString('zh-CN')
}

onMounted(() => {
  loadDetail()
})

const loadDetail = async () => {
  try {
    ensemble.value = await ensembleApi.get(route.params.id)
    if (ensemble.value.missingParts?.length) {
      applyForm.part = ensemble.value.missingParts[0]
    }
  } catch (e) {
    ElMessage.error('加载合奏详情失败')
  }
}

const submitApply = async () => {
  if (!applyForm.part) {
    ElMessage.warning('请选择申请声部')
    return
  }
  submitting.value = true
  try {
    const result = await ensembleApi.apply(ensemble.value.id, {
      applicantId: userStore.userId,
      part: applyForm.part,
      instrument: applyForm.instrument,
      message: applyForm.message
    })
    if (result.success) {
      ElMessage.success('申请已提交！')
      await loadDetail()
    }
  } catch (e) {
    ElMessage.error(e.response?.data?.error || '申请失败')
  } finally {
    submitting.value = false
  }
}

const handleApply = async (applicantId, status) => {
  try {
    const result = await ensembleApi.handleApplication(ensemble.value.id, applicantId, { status })
    if (result.success) {
      ElMessage.success(status === 'approved' ? '已通过申请' : '已拒绝申请')
      await loadDetail()
    }
  } catch (e) {
    ElMessage.error('操作失败')
  }
}

const changeStatus = async (status) => {
  try {
    const result = await ensembleApi.update(ensemble.value.id, { status })
    if (result.success) {
      ElMessage.success('状态已更新')
      await loadDetail()
    }
  } catch (e) {
    ElMessage.error('操作失败')
  }
}
</script>

<style scoped>
.detail-grid {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 24px;
}

.header-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 8px;
  font-size: 14px;
  opacity: 0.9;
}

.card h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  margin-bottom: 16px;
}

.info-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.info-item {
  display: flex;
  align-items: flex-start;
}

.info-label {
  width: 100px;
  flex-shrink: 0;
  color: var(--text-secondary);
  font-size: 14px;
}

.info-value {
  font-size: 14px;
  flex: 1;
}

.description {
  font-size: 14px;
  line-height: 1.8;
  color: var(--text-secondary);
  white-space: pre-wrap;
}

.applications-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.application-item {
  padding: 14px;
  background: var(--bg-light);
  border-radius: 10px;
}

.app-user {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.app-username {
  font-weight: 500;
  font-size: 14px;
}

.app-meta {
  font-size: 12px;
  color: var(--text-secondary);
}

.app-message {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 10px;
  padding: 8px 12px;
  background: white;
  border-radius: 6px;
}

.app-actions {
  display: flex;
  gap: 8px;
}

.members-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.member-item {
  display: flex;
  align-items: center;
  font-size: 14px;
  padding: 6px 0;
}

@media (max-width: 900px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>
