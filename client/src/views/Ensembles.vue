<template>
  <div class="ensembles-page">
    <div class="page-header">
      <div class="container">
        <h1>🎶 合奏计划</h1>
        <p>寻找合奏伙伴，一起演绎经典曲目</p>
      </div>
    </div>

    <div class="container">
      <div class="toolbar card mb-20">
        <div class="toolbar-row">
          <div class="filter-group">
            <label>状态</label>
            <el-select v-model="filters.status" placeholder="全部" clearable style="width: 130px">
              <el-option label="招募中" value="recruiting" />
              <el-option label="已满员" value="full" />
              <el-option label="已结束" value="closed" />
            </el-select>
          </div>
          <div class="filter-group">
            <label>要求水平</label>
            <el-select v-model="filters.requiredLevel" placeholder="全部" clearable style="width: 120px">
              <el-option label="初级" value="初级" />
              <el-option label="中级" value="中级" />
              <el-option label="高级" value="高级" />
            </el-select>
          </div>
          <div class="filter-group">
            <label>搜索</label>
            <el-input v-model="filters.keyword" placeholder="曲目、标题..." clearable style="width: 200px" @keyup.enter="loadEnsembles" />
          </div>
          <el-button type="primary" @click="loadEnsembles">
            <el-icon><Search /></el-icon>
            筛选
          </el-button>
          <div style="flex:1"></div>
          <el-button type="primary" @click="goCreate" v-if="userStore.isLoggedIn">
            <el-icon><Plus /></el-icon>
            发起合奏
          </el-button>
        </div>
      </div>

      <div v-if="ensembles.length" class="grid grid-2 gap-20">
        <div v-for="e in ensembles" :key="e.id" class="card ensemble-card" @click="goDetail(e.id)">
          <div class="ensemble-header">
            <h3>{{ e.title }}</h3>
            <span class="badge" :class="statusBadge(e.status)">{{ statusText(e.status) }}</span>
          </div>
          <div class="ensemble-body">
            <div class="ensemble-info-row">
              <el-icon><MusicNote /></el-icon>
              <span>主曲目：{{ e.mainPiece }}</span>
            </div>
            <div class="ensemble-info-row" v-if="e.creatorPart">
              <el-icon><User /></el-icon>
              <span>发起人声部：{{ e.creatorPart }}</span>
            </div>
            <div class="ensemble-info-row">
              <el-icon><UserFilled /></el-icon>
              <span>缺少声部：{{ e.missingParts.join('、') }}</span>
            </div>
            <div class="ensemble-info-row">
              <el-icon><Trophy /></el-icon>
              <span>要求水平：{{ e.requiredLevel }}</span>
            </div>
            <div class="ensemble-info-row">
              <el-icon><Clock /></el-icon>
              <span>{{ e.rehearsalTime }}</span>
            </div>
          </div>
          <div class="ensemble-footer">
            <div class="creator-info" v-if="e.creator">
              <img :src="e.creator.avatar" class="avatar-sm" alt="" />
              <span>{{ e.creator.username }}</span>
            </div>
            <span class="apply-count">{{ e.applicationCount || 0 }}人申请</span>
          </div>
        </div>
      </div>

      <div v-else class="empty-state">
        <el-icon><MusicNote /></el-icon>
        <p>暂无合奏计划，去发起一个吧！</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, inject } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'
import { ensembleApi } from '../api'
import { ElMessage } from 'element-plus'
import { Search, Plus, MusicNote, User, UserFilled, Trophy, Clock } from '@element-plus/icons-vue'

const userStore = useUserStore()
const router = useRouter()
const requireLogin = inject('requireLogin', () => router.push('/login'))

const ensembles = ref([])

const filters = reactive({
  status: 'recruiting',
  requiredLevel: '',
  keyword: ''
})

const statusText = (s) => {
  const map = { recruiting: '招募中', full: '已满员', closed: '已结束' }
  return map[s] || s
}

const statusBadge = (s) => {
  const map = { recruiting: 'badge-primary', full: 'badge-success', closed: 'badge-danger' }
  return map[s] || 'badge-primary'
}

onMounted(() => {
  loadEnsembles()
})

const loadEnsembles = async () => {
  try {
    const params = {}
    if (filters.status) params.status = filters.status
    if (filters.requiredLevel) params.requiredLevel = filters.requiredLevel
    if (filters.keyword) params.keyword = filters.keyword
    ensembles.value = await ensembleApi.list(params)
  } catch (e) {
    ElMessage.error('加载合奏列表失败')
  }
}

const goDetail = (id) => {
  router.push(`/ensembles/${id}`)
}

const goCreate = () => {
  if (!userStore.isLoggedIn) {
    requireLogin()
    return
  }
  router.push('/ensembles/create')
}
</script>

<style scoped>
.toolbar {
  padding: 20px 24px;
}

.toolbar-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: flex-end;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.filter-group label {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 500;
}

.ensemble-card {
  cursor: pointer;
  display: flex;
  flex-direction: column;
}

.ensemble-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 14px;
}

.ensemble-header h3 {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  flex: 1;
  margin-right: 12px;
  line-height: 1.4;
}

.ensemble-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.ensemble-info-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--text-secondary);
}

.ensemble-info-row .el-icon {
  color: var(--primary-color);
  font-size: 16px;
  flex-shrink: 0;
}

.ensemble-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 14px;
  border-top: 1px solid var(--border-color);
}

.creator-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
}

.apply-count {
  font-size: 13px;
  color: var(--primary-color);
  font-weight: 500;
}
</style>
