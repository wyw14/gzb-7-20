<template>
  <div class="ensemble-create-page">
    <div class="page-header">
      <div class="container">
        <el-button text @click="router.back()" style="color: white; margin-bottom: 12px">
          <el-icon><ArrowLeft /></el-icon> 返回
        </el-button>
        <h1>🎶 发起合奏计划</h1>
        <p>寻找合奏伙伴，一起演绎美妙乐章</p>
      </div>
    </div>

    <div class="container">
      <div class="card form-card">
        <el-form :model="form" label-width="110px" size="large">
          <el-form-item label="合奏标题" required>
            <el-input v-model="form.title" placeholder="如：吉他二重奏·卡农、钢琴小提琴奏鸣曲" maxlength="50" show-word-limit />
          </el-form-item>

          <el-form-item label="主曲目" required>
            <el-input v-model="form.mainPiece" placeholder="如：帕赫贝尔卡农、贝多芬春之奏鸣曲" />
          </el-form-item>

          <el-form-item label="你的声部">
            <el-input v-model="form.creatorPart" placeholder="如：吉他1声部、钢琴、第一小提琴" />
          </el-form-item>

          <el-form-item label="缺少声部" required>
            <div class="parts-editor">
              <div class="parts-tags" v-if="form.missingParts.length">
                <el-tag
                  v-for="(p, idx) in form.missingParts"
                  :key="idx"
                  closable
                  @close="removePart(idx)"
                  type="warning"
                  style="margin-right:8px;margin-bottom:6px"
                >
                  {{ p }}
                </el-tag>
              </div>
              <div class="add-part-row">
                <el-input v-model="newPart" placeholder="输入声部名称" style="width:200px" @keyup.enter="addPart" />
                <el-button @click="addPart" type="primary" plain>
                  <el-icon><Plus /></el-icon>
                  添加声部
                </el-button>
              </div>
              <div class="quick-parts">
                <span class="quick-label">快速添加：</span>
                <el-button v-for="p in quickParts" :key="p" size="small" @click="addQuickPart(p)" :disabled="form.missingParts.includes(p)">
                  {{ p }}
                </el-button>
              </div>
            </div>
          </el-form-item>

          <el-form-item label="要求水平" required>
            <el-radio-group v-model="form.requiredLevel">
              <el-radio-button value="初级">初级</el-radio-button>
              <el-radio-button value="中级">中级</el-radio-button>
              <el-radio-button value="高级">高级</el-radio-button>
            </el-radio-group>
          </el-form-item>

          <el-form-item label="排练时间" required>
            <el-input v-model="form.rehearsalTime" placeholder="如：每周六下午3:00-5:00" />
          </el-form-item>

          <el-form-item label="排练地点">
            <el-input v-model="form.location" placeholder="如：星海音乐厅排练室" />
          </el-form-item>

          <el-form-item label="详细说明">
            <el-input
              v-model="form.description"
              type="textarea"
              :rows="5"
              placeholder="描述你的合奏计划、对伙伴的要求、排练目标等..."
              maxlength="500"
              show-word-limit
            />
          </el-form-item>

          <el-form-item>
            <el-button type="primary" size="large" :loading="submitting" @click="submit">
              <el-icon><Check /></el-icon>
              发布合奏计划
            </el-button>
            <el-button size="large" @click="router.back()">取消</el-button>
          </el-form-item>
        </el-form>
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
import { ArrowLeft, Plus, Check } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()
const requireLogin = inject('requireLogin', () => router.push('/login'))

const submitting = ref(false)
const newPart = ref('')

const form = reactive({
  creatorId: '',
  title: '',
  mainPiece: '',
  creatorPart: '',
  missingParts: [],
  requiredLevel: '中级',
  rehearsalTime: '',
  location: '',
  description: ''
})

const quickParts = [
  '吉他2声部', '小提琴', '大提琴', '中提琴',
  '钢琴', '长笛', '双簧管', '小号',
  '第二小提琴', '贝斯', '架子鼓', '尤克里里'
]

onMounted(() => {
  if (!userStore.isLoggedIn) {
    requireLogin()
    return
  }
  form.creatorId = userStore.userId
})

const addPart = () => {
  const p = newPart.value.trim()
  if (!p) return
  if (form.missingParts.includes(p)) {
    ElMessage.warning('该声部已添加')
    return
  }
  form.missingParts.push(p)
  newPart.value = ''
}

const addQuickPart = (p) => {
  if (!form.missingParts.includes(p)) {
    form.missingParts.push(p)
  }
}

const removePart = (idx) => {
  form.missingParts.splice(idx, 1)
}

const submit = async () => {
  if (!form.title) {
    ElMessage.warning('请填写合奏标题')
    return
  }
  if (!form.mainPiece) {
    ElMessage.warning('请填写主曲目')
    return
  }
  if (!form.missingParts.length) {
    ElMessage.warning('请至少添加一个缺少的声部')
    return
  }
  if (!form.rehearsalTime) {
    ElMessage.warning('请填写排练时间')
    return
  }

  submitting.value = true
  try {
    const result = await ensembleApi.create({ ...form })
    if (result.success) {
      ElMessage.success('合奏计划已发布！')
      router.push(`/ensembles/${result.ensemble.id}`)
    }
  } catch (e) {
    ElMessage.error(e.response?.data?.error || '发布失败')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.form-card {
  max-width: 720px;
  margin: 0 auto;
  padding: 32px;
}

.parts-editor {
  width: 100%;
}

.parts-tags {
  margin-bottom: 10px;
}

.add-part-row {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.quick-parts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.quick-label {
  font-size: 13px;
  color: var(--text-secondary);
}
</style>
