export function sceneUSD(state) {
  const colors={normal:'(0.10, 0.72, 0.58)',warning:'(1, 0.62, 0.10)',critical:'(0.94, 0.20, 0.25)'};
  const cube=(name,pos,scale,color)=>`    def Cube "${name}" {
        double size = 1
        color3f[] primvars:displayColor = [${color}]
        double3 xformOp:translate = (${pos.join(', ')})
        double3 xformOp:scale = (${scale.join(', ')})
        uniform token[] xformOpOrder = ["xformOp:translate", "xformOp:scale"]
    }`;
  const parts=[cube('Floor',[0,-0.15,0],[15,0.3,7],'(0.17, 0.22, 0.28)')];
  state.data.forEach((m,i)=>{
    const x=(i-1)*4.5;
    const severity=state.observations.find(o=>o.id===m.id).severity;
    parts.push(`    def Xform "Machine_${i+1}" {
        custom string machineId = "${m.id}"
        custom string operatingMode = "${m.operatingMode||'running'}"
        custom string operatingState = "${severity}"
        custom float temperatureC = ${m.temp}
        custom float vibrationRms = ${m.vibration}
${cube('Base',[x,0.18,0],[2.8,0.36,2.6],'(0.24, 0.30, 0.37)')}
${cube('Housing',[x,1.25,0],[2.3,1.8,2.1],'(0.42, 0.51, 0.59)')}
${cube('StatusBeacon',[x,2.35,0],[0.45,0.4,0.45],colors[severity])}
    }`);
  });
  return `#usda 1.0
(
    defaultPrim = "Factory"
    upAxis = "Y"
    metersPerUnit = 1
)
def Xform "Factory" {
${parts.join('\n')}
}
`;
}
