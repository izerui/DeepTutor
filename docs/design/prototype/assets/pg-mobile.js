"use strict";
PAGES.mobile={
  render(el){
    el.innerHTML=`<div class="pbody preview-phones">${[["home","从主题开始"],["lesson","学一节课"],["practice","复习错题"]].map(([page,title])=>`<section><h2>${title}</h2><iframe title="${title}" src="${FILES[page]}" width="375" height="812"></iframe></section>`).join("")}</div>`;
  }
};
