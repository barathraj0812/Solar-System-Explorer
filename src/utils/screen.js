import { Vector3 } from 'three';

const ndc = new Vector3();
const edge = new Vector3();
const right = new Vector3();
const edgePoint = { x: 0, y: 0, visible: false };

export function projectToScreen(worldPosition, camera, width, height, out) {
  ndc.copy(worldPosition).project(camera);
  out.x = (ndc.x * 0.5 + 0.5) * width;
  out.y = (-ndc.y * 0.5 + 0.5) * height;
  out.visible = ndc.z > -1 && ndc.z < 1;
  return out;
}

/** Apparent radius in pixels of a sphere at worldPosition. */
export function projectedRadius(worldPosition, radius, camera, width, height, centre) {
  right.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(radius);
  edge.copy(worldPosition).add(right);
  projectToScreen(edge, camera, width, height, edgePoint);
  return Math.hypot(edgePoint.x - centre.x, edgePoint.y - centre.y);
}
