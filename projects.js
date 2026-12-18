// 每一项同时生成桌面文件夹、简介、工作室列表和屏幕画面。
// 换图时请把文件放在 assets 里，填写相对路径。确认是正式作品后将 draft 改为 false。
const projects = [
  {
    id: 'identity', title: '品牌视觉', draft: true,
    description: '一枚花形标志旋转、重复，在群青色底上铺成一片连续的几何纹样。',
    image: 'assets/form.svg', fit: 'cover', alt: '群青色背景上的白色花形标志与连续几何纹样',
    folder: 'blue', mark: 'flower'
  },
  {
    id: 'poster', title: '海报设计', draft: true,
    description: '一张以字母为主角的海报。黑色粗体与细线在橙红色底上交叠，形成明暗和疏密的对比。',
    image: 'assets/type.svg', paper: '#ff5524', alt: '橙红底色的黑白大字排版实验',
    folder: 'amber', mark: 'type'
  },
  {
    id: 'packaging', title: '包装设计', draft: true,
    description: '同一个盒型，三组配色。让色带绕过折角，看看平面图案在立体包装上如何衔接。',
    image: 'assets/fold.svg', fit: 'cover', alt: '浅紫色空间中的三只几何图案包装盒',
    folder: 'lilac', mark: 'box'
  }
]
