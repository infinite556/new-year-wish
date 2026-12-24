export function stepPendulum(pendulum, dt, driveX, driveZ, stiffness = 34, damping = 3.1) {
  const ax = -stiffness * pendulum.rx - damping * pendulum.vx + driveX;
  const az = -stiffness * pendulum.rz - damping * pendulum.vz + driveZ;

  pendulum.vx += ax * dt;
  pendulum.vz += az * dt;
  pendulum.rx = Math.max(-0.28, Math.min(0.28, pendulum.rx + pendulum.vx * dt));
  pendulum.rz = Math.max(-0.28, Math.min(0.28, pendulum.rz + pendulum.vz * dt));
}
