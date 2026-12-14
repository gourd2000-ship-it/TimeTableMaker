import { useState } from 'react';
import { transitionStage } from '../core/workflow';
import { useProjectStore } from '../store/project';
import type { ProjectSnapshot } from '../core/schema';
const labels:Record<ProjectSnapshot['stage'],string>={working:'작업 중 / 재검토',phase1:'1차 공통 배정',draft:'공유용 초안',phase2:'2차 담임 편성',confirmed:'확정본'};
export function WorkflowControls(){const {project,edit}=useProjectStore();const [message,setMessage]=useState('');function move(stage:'phase1'|'draft'|'phase2'){try{const next=transitionStage(project,stage);edit(p=>{p.stage=next.stage;});setMessage(`${labels[stage]} 단계로 전환했습니다.`);}catch(e){setMessage(e instanceof Error?e.message:'단계를 변경하지 못했습니다.');}}return <div className="workflow-controls"><strong>편성 단계: {labels[project.stage]}</strong><button onClick={()=>move('phase1')}>1차 공통 배정</button><button onClick={()=>move('draft')}>공통 배정 완료</button><button onClick={()=>move('phase2')}>2차 담임 편성</button>{message&&<p role="status">{message}</p>}</div>}
