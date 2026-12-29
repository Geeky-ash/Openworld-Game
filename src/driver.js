import { T, V, clamp } from './base'

// Car-local hip centre, steering wheel centre and rim radius, in metres.
// The convertibles have a higher cushion than the enclosed coupes.
const cabins = {
  c60: [-0.36, 0.59, 0.47, 0.88, 0.024, 0.203],
  c67: [-0.347, 0.428, 0.465, 0.818, 0.038, 0.185],
  c64: [-0.34, 0.362, 0.57, 0.715, 0.145, 0.164],
  sting: [-0.375, 0.376, 0.405, 0.754, -0.01, 0.175],
  bike: [0, 0.815, 0.225, 0.925, -0.421, 0.351],
  standard: [-0.375, 0.394, 0.424, 0.77, -0.015, 0.17],
}

const at = (b) => b.getWorldPosition(V())
export function aim(parent, child, direction) {
  const from = at(child).sub(at(parent)).normalize()
  const turn = new T.Quaternion().setFromUnitVectors(from, direction.normalize())
  const base = parent.parent.getWorldQuaternion(new T.Quaternion())
  parent.quaternion.premultiply(base.clone().invert().multiply(turn).multiply(base))
  parent.updateMatrixWorld(true)
}

export function reach(a, b, c, target, bend) {
  const start = at(a),
    joint = at(b)
  const upper = start.distanceTo(joint),
    lower = joint.distanceTo(at(c))
  const line = target.clone().sub(start)
  const d = clamp(line.length(), Math.abs(upper - lower) + 0.001, upper + lower - 0.001)
  line.normalize()
  const along = (upper * upper - lower * lower + d * d) / (2 * d)
  bend.addScaledVector(line, -line.dot(bend)).normalize()
  aim(
    a,
    b,
    line.multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - along * along))),
  )
  aim(b, c, target.sub(at(b)))
}

export function seatDriver(g) {
  const { hero, auto } = g
  const { model, hips } = hero
  const bike = auto.userData.spec?.bike
  const joints = []
  model.traverse((b) => {
    if (b.isBone && /^(Spine|Head|Left|Right)(Arm|ForeArm|Hand|UpLeg|Leg|Foot)?$/.test(b.name))
      joints.push({ b, stand: b.quaternion.clone() })
  })
  const [x, y, z, wy, wz, radius] = cabins[auto.userData.spec?.meta.id] || cabins.standard
  // Work in the car's axes before attaching Leonard. Reuse the walking skin,
  // leaving its floor shadow and weapon rack on the hidden pedestrian root.
  hero.root.visible = false
  model.removeFromParent()
  model.position.set(x, y - hips.position.y * 0.01, z)
  if (bike) {
    model.getObjectByName('Spine').rotateX(0.72)
    model.getObjectByName('Head').rotateX(-0.59)
  }
  model.updateMatrixWorld(true)
  const bone = (name) => model.getObjectByName(name)
  hero.limbs = []
  const animated = []
  for (const side of ['Left', 'Right']) {
    const sign = side === 'Left' ? -1 : 1
    const thigh = bone(side + 'UpLeg'),
      shin = bone(side + 'Leg'),
      foot = bone(side + 'Foot')
    aim(thigh, shin, bike ? V(0.41 * sign, -0.21, -1) : V(0.08 * sign, 0.13, -1))
    aim(shin, foot, bike ? V(0.05 * sign, -1, -0.24) : V(0, -0.8, -0.65))
    aim(foot, bone(side + 'ToeBase'), V(0.09 * sign, -0.22, -1))

    const arm = bone(side + 'Arm'),
      fore = bone(side + 'ForeArm'),
      hand = bone(side + 'Hand')
    hero.limbs.push({
      sign,
      thigh,
      shin,
      foot,
      toe: bone(side + 'ToeBase'),
      arm,
      fore,
      hand,
      ankle: at(foot),
    })
    const chain = [arm, fore, hand],
      rest = chain.map((b) => b.quaternion.clone())
    // Solve three hand placements at entry. Steering only interpolates rotations.
    const poses = [0, -1, 1].map((steer) => {
      chain.forEach((b, i) => b.quaternion.copy(rest[i]))
      const a = 0.24 - sign * steer * 0.53
      const grip = bike
        ? V(sign * radius, wy, wz + sign * steer * 0.022)
        : V(x + sign * radius * Math.cos(a), wy + radius * Math.sin(a), wz - 0.2 * radius * Math.sin(a))
      const wrist = grip.clone().add(V(sign * 0.018, bike ? 0.036 : -0.025, 0.075))
      reach(arm, fore, hand, wrist, V(0.3 * sign, -1, 0))
      aim(hand, bone(side + 'HandMiddle1'), grip.sub(at(hand)))
      return chain.map((b) => b.quaternion.clone())
    })
    chain.forEach((b, i) => animated.push({ b, poses: poses.map((p) => p[i]) }))
  }
  hero.seated = model.position.clone()
  for (const info of joints) info.seat = info.b.quaternion.clone()
  hero.joints = joints
  auto.add(model)
  hero.steerDriver = (steer) => {
    const end = steer < 0 ? 1 : 2
    for (const { b, poses } of animated) b.quaternion.slerpQuaternions(poses[0], poses[end], Math.abs(steer))
  }
  hero.steerDriver(g.steer)
}
