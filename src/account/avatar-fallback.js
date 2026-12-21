function personnagePixel(id) {
  const n = [...id].reduce((total,c) => total + c.charCodeAt(0),0);
  const palette = ["#d99373","#a86a47","#f4c398","#784d3e"];
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 12 12");
  svg.setAttribute("aria-hidden","true");
  svg.classList.add("pixel-avatar");
  for (const [x,y,w,h,fill] of [[3,1,6,3,"#282037"],[3,3,6,5,palette[n%4]],[4,4,1,1,"#282037"],[7,4,1,1,"#282037"],[5,7,2,1,"#a44b55"],[2,9,8,3,["#e765af","#8169ef","#53bdb6"][n%3]]]) {
    const rect = document.createElementNS(svg.namespaceURI,"rect");
    for (const [cle,valeur] of Object.entries({x,y,width:w,height:h,fill})) rect.setAttribute(cle,valeur);
    svg.append(rect);
  }
  return svg;
}
