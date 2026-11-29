<script setup lang="ts">
import { useSection } from '@/composables/useSection';
import { computed } from 'vue';
import { siteData } from '@/stores/siteState';
import type { Resume } from '@/types';
import EmptyState from '@/components/common/EmptyState.vue';

/**
 * 简历数据由 site/resume 在挂载后异步写入，必须在 computed 中实时读取，
 * 不能在 setup 时从模块常量解构（那样拿到的是空快照，且字段为 undefined 会让渲染抛错）。
 */
const emptyPersonalInfo: Resume['personalInfo'] = {
  name: '',
  title: '',
  age: '',
  location: '',
  avatar: '',
  contact: { phone: '', email: '', github: '' },
};
const emptyEducation: Resume['education'] = { school: '', major: '', degree: '', period: '', achievements: [] };

const resume = computed(() => siteData.resumeData);
const personalInfo = computed<Resume['personalInfo']>(() => {
  const info = resume.value?.personalInfo;
  return info ? { ...emptyPersonalInfo, ...info, contact: { ...emptyPersonalInfo.contact, ...info.contact } } : emptyPersonalInfo;
});
const advantages = computed(() => resume.value?.advantages ?? []);
const links = computed(() => resume.value?.links ?? {});
const skills = computed(() => resume.value?.skills ?? []);
const workExperience = computed(() => resume.value?.workExperience ?? []);
const projects = computed(() => resume.value?.projects ?? []);
const education = computed<Resume['education']>(() =>
  resume.value?.education ? { ...emptyEducation, ...resume.value.education } : emptyEducation
);

/** 简历是配置型数据：关键字段全空时展示空态，而不是一片空白骨架 */
const hasResume = computed(
  () =>
    Boolean(personalInfo.value.name) ||
    Boolean(education.value.school) ||
    advantages.value.length > 0 ||
    projects.value.length > 0 ||
    workExperience.value.length > 0
);

/** 技能名称（去掉熟练度后缀） */
const skillTags = computed(() =>
  skills.value.map((s) => {
    const parts = String(s).split('(');
    const name = parts[0].trim();
    let level = 50;
    if (parts.length > 1) {
      const m = /(\d+)%/.exec(parts[1]);
      if (m) level = parseInt(m[1], 10);
    }
    return { name, level };
  })
);

useSection('site/resume');
</script>

<template>
  <div class="resume-page">
    <div class="resume-page__inner">
      <EmptyState v-if="!hasResume" text="暂无简历信息" hint="在后台完善简历内容后展示" />
      <template v-else>
      <!-- 个人信息：网格底 + 红色标尺 + 方括号标题 -->
      <header class="resume-hero hud-frame">
        <div class="resume-hero__ruler" aria-hidden="true" />
        <div class="resume-hero__eyebrow" aria-hidden="true">// RESUME_01 &nbsp; PROFILE</div>

        <div class="resume-hero__main">
          <div class="resume-hero__avatar">
            <img :src="personalInfo.avatar" :alt="personalInfo.name" />
          </div>

          <div class="resume-hero__info">
            <h1 class="resume-hero__name">
              <span class="resume-hero__bracket" aria-hidden="true">[</span>
              {{ personalInfo.name }}
              <span class="resume-hero__bracket" aria-hidden="true">]</span>
            </h1>
            <p class="resume-hero__title">{{ personalInfo.title }}</p>

            <div class="resume-hero__meta">
              <span><b>AGE</b>{{ personalInfo.age }}</span>
              <span><b>LOC</b>{{ personalInfo.location }}</span>
            </div>

            <div class="resume-hero__contact">
              <a v-if="personalInfo.contact.phone" :href="`tel:${personalInfo.contact.phone}`">
                <AppIcon name="phone" size="14px" />{{ personalInfo.contact.phone }}
              </a>
              <a v-if="personalInfo.contact.email" :href="`mailto:${personalInfo.contact.email}`">
                <AppIcon name="envelope" size="14px" />{{ personalInfo.contact.email }}
              </a>
              <a v-if="personalInfo.contact.github" :href="personalInfo.contact.github" target="_blank" rel="noopener noreferrer">
                <AppIcon name="github" type="brand" size="14px" />GitHub
              </a>
            </div>
          </div>
        </div>
      </header>

      <div class="resume-cols">
        <!-- 左栏 -->
        <aside class="resume-cols__left">
          <!-- 个人优势 -->
          <section class="resume-panel hud-frame">
            <h3 class="resume-panel__title"><span>01</span><AppIcon name="user" /><em>个人优势</em></h3>
            <ul class="resume-list">
              <li v-for="(item, i) in advantages" :key="i">{{ item }}</li>
            </ul>
          </section>

          <!-- 专业技能 -->
          <section class="resume-panel hud-frame">
            <h3 class="resume-panel__title"><span>02</span><AppIcon name="code" /><em>专业技能</em></h3>
            <div class="skill-grid">
              <span v-for="(tag, i) in skillTags" :key="i" class="skill-tag" :style="{ '--l': `${tag.level}%` }">
                {{ tag.name }}
              </span>
            </div>
          </section>

          <!-- 教育背景 -->
          <section class="resume-panel hud-frame">
            <h3 class="resume-panel__title"><span>03</span><AppIcon name="graduation-cap" /><em>教育背景</em></h3>
            <div class="resume-panel__sub">
              <h4>{{ education.school }}</h4>
              <p>{{ education.major }} | {{ education.degree }}</p>
              <p v-if="education.period" class="tag-period">{{ education.period }}</p>
            </div>
            <ul class="resume-list">
              <li v-for="(item, i) in education.achievements" :key="i">{{ item }}</li>
            </ul>
          </section>

          <!-- 相关链接 -->
          <section class="resume-panel hud-frame">
            <h3 class="resume-panel__title"><span>04</span><AppIcon name="globe" /><em>相关链接</em></h3>
            <div class="link-list">
              <a v-if="links.github" :href="links.github" target="_blank" rel="noopener noreferrer" class="link-row">
                <AppIcon name="github" type="brand" size="14px" />GitHub
              </a>
              <a v-if="links.csdn" :href="links.csdn" target="_blank" rel="noopener noreferrer" class="link-row">
                <AppIcon name="globe" size="14px" />CSDN 技术博客
              </a>
              <a v-if="links.blog" :href="links.blog" target="_blank" rel="noopener noreferrer" class="link-row">
                <AppIcon name="diagram-project" size="14px" />开源项目作品
              </a>
            </div>
          </section>
        </aside>

        <!-- 右栏 -->
        <div class="resume-cols__right">
          <!-- 工作经历 -->
          <section class="resume-panel hud-frame">
            <h3 class="resume-panel__title"><span>05</span><AppIcon name="briefcase" /><em>工作经历</em></h3>
            <div class="timeline">
              <div v-for="(job, i) in workExperience" :key="i" class="timeline__item">
                <div class="timeline__head">
                  <h4>{{ job.company }}</h4>
                  <span class="tag-period">{{ job.period }}</span>
                </div>
                <p class="timeline__role">{{ job.position }}</p>
                <ul class="resume-list">
                  <li v-for="(r, j) in job.responsibilities" :key="j">{{ r }}</li>
                </ul>
              </div>
            </div>
          </section>

          <!-- 项目经历 -->
          <section class="resume-panel hud-frame">
            <h3 class="resume-panel__title"><span>06</span><AppIcon name="diagram-project" /><em>项目经历</em></h3>

            <div class="proj-list">
              <article v-for="(project, i) in projects" :key="i" class="proj">
                <header class="proj__head">
                  <div class="proj__head-row">
                    <h4>{{ project.name }}</h4>
                    <span class="tag-period">{{ project.period }}</span>
                  </div>
                  <p class="proj__role">{{ project.role }}</p>
                </header>

                <div class="proj__body">
                  <div v-if="project.description?.length" class="proj__block">
                    <h5>项目介绍</h5>
                    <p v-for="(d, j) in project.description" :key="j">{{ d }}</p>
                  </div>

                  <div v-if="project.techStack" class="proj__block">
                    <h5>技术栈</h5>
                    <div class="proj__stack">
                      <template v-if="typeof project.techStack === 'string'">
                        <span>{{ project.techStack }}</span>
                      </template>
                      <template v-else>
                        <span>前端: {{ project.techStack.frontend }}</span>
                        <span>后端: {{ project.techStack.backend }}</span>
                        <span>部署: {{ project.techStack.deployment }}</span>
                      </template>
                    </div>
                  </div>

                  <div v-if="project.highlights?.length" class="proj__block">
                    <h5>项目亮点</h5>
                    <ul class="resume-list">
                      <li v-for="(h, j) in project.highlights" :key="j">{{ h }}</li>
                    </ul>
                  </div>

                  <div v-if="project.challenges?.length" class="proj__block">
                    <h5>项目难点</h5>
                    <ul class="resume-list">
                      <li v-for="(c, j) in project.challenges" :key="j">{{ c }}</li>
                    </ul>
                  </div>

                  <div v-if="project.achievements?.length" class="proj__block">
                    <h5>业绩</h5>
                    <ul class="resume-list">
                      <li v-for="(a, j) in project.achievements" :key="j">{{ a }}</li>
                    </ul>
                  </div>

                  <div v-if="project.repositories?.length" class="proj__block">
                    <h5>相关链接</h5>
                    <div class="proj__repos">
                      <span v-for="(repo, j) in project.repositories" :key="j" class="proj__repo">
                        <b>{{ repo.name }}</b>
                        <a :href="repo.url" target="_blank" rel="noopener noreferrer">{{ repo.url }}</a>
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </section>
        </div>
      </div>
      </template>
    </div>
  </div>
</template>

<style scoped lang="scss">
.resume-page {
  min-height: 100vh;
  padding: 92px 16px 48px;
  background: var(--hud-bg);
  color: var(--hud-text);
  font-family: var(--hud-font);

  @media (min-width: 640px) {
    padding-right: 24px;
    padding-left: 24px;
  }

  &__inner {
    max-width: 1024px;
    margin: 0 auto;
  }
}

/* 个人信息头 */
.resume-hero {
  position: relative;
  margin-bottom: 24px;
  padding: 34px 24px 28px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);

  &__ruler {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 3px;
    background: repeating-linear-gradient(to right, var(--hud-red) 0 12px, transparent 12px 18px);
  }

  &__eyebrow {
    position: relative;
    z-index: 2;
    margin-bottom: 20px;
    color: var(--hud-sub);
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
    font-size: 10px;
    line-height: 14px;
    letter-spacing: 0.14em;
  }

  &__main {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;

    @media (min-width: 768px) {
      flex-direction: row;
      align-items: flex-start;
      gap: 28px;
    }
  }

  &__avatar {
    position: relative;
    flex: none;
    width: 112px;
    height: 112px;
    border: 1px solid var(--hud-red);
    padding: 6px;
    background: var(--hud-panel-2);

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    /* 右下红角标 */
    &::after {
      content: '';
      position: absolute;
      right: -1px;
      bottom: -1px;
      width: 14px;
      height: 14px;
      background: var(--hud-red);
    }
  }

  &__info {
    flex: 1 1 auto;
    min-width: 0;
    text-align: center;

    @media (min-width: 768px) {
      text-align: left;
    }
  }

  &__name {
    display: inline-flex;
    align-items: baseline;
    gap: 0.2em;
    color: var(--hud-white);
    font-size: 28px;
    font-weight: 700;
    line-height: 1.25;
  }

  &__bracket {
    color: var(--hud-red);
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  }

  &__title {
    margin-top: 4px;
    color: var(--hud-red);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.04em;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 18px;
    margin-top: 14px;
    color: var(--hud-text);
    font-size: 13px;

    @media (min-width: 768px) {
      justify-content: flex-start;
    }

    span {
      display: inline-flex;
      align-items: baseline;
      gap: 8px;
    }

    b {
      color: var(--hud-sub);
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.12em;
    }
  }

  &__contact {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin-top: 16px;

    @media (min-width: 768px) {
      justify-content: flex-start;
    }

    a {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 6px 10px;
      border: 1px solid var(--hud-line);
      color: var(--hud-text) !important;
      font-size: 12px;
      transition: border-color 0.2s ease, color 0.2s ease;

      :deep(svg) {
        color: var(--hud-red);
      }

      &:hover {
        border-color: var(--hud-red);
        color: var(--hud-red) !important;
      }
    }
  }
}

/* 两栏布局 */
.resume-cols {
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px;

  @media (min-width: 1024px) {
    grid-template-columns: 1fr 2fr;
  }

  &__left,
  &__right {
    display: flex;
    flex-direction: column;
    gap: 24px;
    min-width: 0;
  }
}

/* 通用内容面板 */
.resume-panel {
  position: relative;
  padding: 24px 20px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);

  > * {
    position: relative;
    z-index: 2;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 18px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--hud-line);
    color: var(--hud-white);
    font-size: 16px;
    font-weight: 700;

    > span {
      color: var(--hud-red);
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
      font-size: 11px;
      letter-spacing: 0.08em;
    }

    :deep(svg) {
      color: var(--hud-red);
      font-size: 15px;
    }

    em {
      font-style: normal;
    }
  }

  &__sub {
    margin-bottom: 14px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--hud-line);

    h4 {
      color: var(--hud-white);
      font-size: 15px;
      font-weight: 700;
    }

    p {
      margin-top: 3px;
      color: var(--hud-sub);
      font-size: 12px;
    }
  }
}

/* 列表项：红色方点替代圆点 */
.resume-list {
  display: flex;
  flex-direction: column;
  gap: 8px;

  li {
    position: relative;
    padding-left: 16px;
    color: var(--hud-text);
    font-size: 13px;
    line-height: 1.65;

    &::before {
      content: '';
      position: absolute;
      top: 8px;
      left: 0;
      width: 6px;
      height: 6px;
      background: var(--hud-red);
    }
  }
}

/* 技能网格：方块 + 底部熟练度进度 */
.skill-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 10px;
}

.skill-tag {
  position: relative;
  overflow: hidden;
  padding: 9px 10px 12px;
  border: 1px solid var(--hud-line);
  color: var(--hud-text);
  font-size: 12px;
  cursor: default;
  transition: border-color 0.2s ease, color 0.2s ease;

  &::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    height: 2px;
    width: var(--l);
    background: var(--hud-red);
  }

  &:hover {
    border-color: var(--hud-red);
    color: var(--hud-red);
  }
}

/* 相关链接 */
.link-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.link-row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  border: 1px solid var(--hud-line);
  color: var(--hud-red) !important;
  font-size: 13px;
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
  }
}

/* 经历时间线：1px 竖线 + 红色方节点 */
.timeline {
  border-left: 1px solid var(--hud-line);
  padding-left: 20px;

  &__item {
    position: relative;

    & + & {
      margin-top: 26px;
    }

    /* 方节点 */
    &::before {
      content: '';
      position: absolute;
      top: 4px;
      left: -24px;
      width: 7px;
      height: 7px;
      background: var(--hud-red);
    }
  }

  &__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;

    h4 {
      color: var(--hud-white);
      font-size: 15px;
      font-weight: 700;
    }
  }

  &__role {
    margin: 4px 0 10px;
    color: var(--hud-sub);
    font-size: 12px;
  }
}

/* 时间标签 */
.tag-period {
  flex: none;
  padding: 3px 8px;
  border: 1px solid var(--hud-red);
  color: var(--hud-red);
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  font-size: 11px;
  line-height: 1.4;
}

/* 项目卡 */
.proj-list {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.proj {
  border: 1px solid var(--hud-line);

  &__head {
    padding: 14px 16px;
    border-bottom: 1px solid var(--hud-line);
    background: var(--hud-panel-2);
  }

  &__head-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;

    h4 {
      color: var(--hud-white);
      font-size: 15px;
      font-weight: 700;
    }
  }

  &__role {
    margin-top: 4px;
    color: var(--hud-sub);
    font-size: 12px;
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px;
  }

  &__block {
    h5 {
      margin-bottom: 8px;
      padding-left: 10px;
      border-left: 2px solid var(--hud-red);
      color: var(--hud-white);
      font-size: 13px;
      font-weight: 700;
    }

    > p {
      color: var(--hud-text);
      font-size: 13px;
      line-height: 1.7;

      & + p {
        margin-top: 4px;
      }
    }
  }

  &__stack {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;

    span {
      padding: 4px 8px;
      border: 1px solid var(--hud-line);
      color: var(--hud-text);
      font-size: 11px;
    }
  }

  &__repos {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  &__repo {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 8px;
    font-size: 12px;

    b {
      color: var(--hud-sub);
      font-weight: 600;
    }

    a {
      color: var(--hud-red) !important;
      word-break: break-all;

      &:hover {
        text-decoration: underline;
      }
    }
  }
}
</style>
