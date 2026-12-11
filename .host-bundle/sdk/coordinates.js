const axisVectors = Object.freeze({
    '+X': [1, 0, 0], '-X': [-1, 0, 0], '+Y': [0, 1, 0], '-Y': [0, -1, 0], '+Z': [0, 0, 1], '-Z': [0, 0, -1],
});
const fingerprints = {
    "+X|none": "506e7ec3df287c988653bdb47017883a01f1195de3270c3fdc732dfb56f738cf",
    "+X|+Y": "fd7eb66d6dbcbd51ab0cc8dd2ce5be992dfc03588a9780500e530fdbbf9ed8ea",
    "+X|-Y": "a99e6d5e2e54629a3438288ca5f5c68f713ccdb75092037e876c9e56fb47196d",
    "+X|+Z": "3aa988eeb9117d85a1570ce27c45cf8a4dccceaf49ca3bdf706b525004f07f70",
    "+X|-Z": "5a037208958d0dcbea70e8bf9b917d7e99d503df3ab3ac18966714c0129a2d63",
    "-X|none": "a50f03b31e6437388bfc8b94558b7fba44800c303a92ea376c8be3c0ddd7551b",
    "-X|+Y": "a202f9672253680a39ab7900a595bc03a22180570876534a45716b528e54a01e",
    "-X|-Y": "02d1fefdf505f55d4d4ac931b14072b4510a6e931867182414135837d8e45463",
    "-X|+Z": "9b2868218140fb9270460bebc48c7c42bb057203700b2665b19a6302b26a16ba",
    "-X|-Z": "7c311fc798e27a160d0347860c6c281a34f788b7eb4b2730dfadad8e210f667e",
    "+Y|none": "c36686aeae8de184de57def5050cf380bcf4e73b6a9f89c0429d4e053920d369",
    "+Y|+X": "3775f40461319e0c7c122b183f660f5db544c07b82d36887d4097268f3a94e2c",
    "+Y|-X": "d65bd42bd413ae8c09d85fcd4a5e0f4cb6cd573feb68adfe7cb13e01d31ed748",
    "+Y|+Z": "5e0c49c18b980bccfeefce4abfb0855b024fd79abb6eacc8dcac82488a397298",
    "+Y|-Z": "dc90b8e4c61912f95db3eae11a92e17bcd8e8da4a8c7410f7bf144dda38e02f2",
    "-Y|none": "6ed47b8870a48bc8f0687a514614bf79a6eb3c3f941dcc4822b6d3cbed8acc57",
    "-Y|+X": "82a1e955845313f8fefa3d7c025cc89bcbfa122fd6915629a831ad2e8948fa0b",
    "-Y|-X": "749e54e1eb0e5a4e4dc5fe03f250fa437d3668140fd502ebb25761317ba6b263",
    "-Y|+Z": "1408bc6d9812db04f566ae2295bd1f755c5d81d9917c4daffaaaac4ad32ea452",
    "-Y|-Z": "c433012d5b9472ea098ebbb4e46f6045f9ab2db12a2e62a94723e4375f4405dd",
    "+Z|none": "a0a21f8bdc3c2f898b93934d6d23d4c0b2691177e6c36d73e61ec3f4d6dd1f8f",
    "+Z|+X": "b1886c8231774fdcea0bd6fde19c057326f45661775a2d294095afcbf8287670",
    "+Z|-X": "cc806e9f3baf901a75690d70fc16e385c1f89780e4e3493be132c1a238c68c59",
    "+Z|+Y": "0fc890cf8ca0d22da971b0c52550fb071f1385ca3789bcc5835f3a69835544e4",
    "+Z|-Y": "8a24b814497e151c8dbc10451bf90b685cdce4d5ae8cf6a59bfc86c0803926da",
    "-Z|none": "4cdaa73e0c356e2b016d33e4d728152204a4eff639e09547ad16a3dd7f17d94d",
    "-Z|+X": "8225a509233de0b43fa54e86aa5f8d2152f2d94fdb93c1dea2bfdfc2743ea7b6",
    "-Z|-X": "a092c4ffc8dab90f101cedd02e29d98047ee74fb0ca44ecef1709cd73d3d3e17",
    "-Z|+Y": "491cc95db997e779d284de53c537d9fa00fe1a77b8a3ffc62aea4d0196412892",
    "-Z|-Y": "58144e7692145ca9f537922df6f8dd336c3e34ae4363b868bfb2b4a7a053c7b3"
};
const presets = {
    z_up_x_forward: ['+Z', '+X'], y_up_x_forward: ['+Y', '+X'], y_up_neg_z_forward: ['+Y', '-Z'],
};
export class UndefinedDirection extends Error {
}
export class UnsupportedTransform extends Error {
}
export class Convention {
    up_axis;
    forward_axis;
    definition_hash;
    handedness = 'right';
    length_unit = 'm';
    angle_unit = 'rad';
    version = 1;
    constructor(up_axis, forward_axis = null) {
        this.up_axis = up_axis;
        this.forward_axis = forward_axis;
        if (!Object.prototype.hasOwnProperty.call(axisVectors, up_axis) || (forward_axis !== null && !Object.prototype.hasOwnProperty.call(axisVectors, forward_axis)))
            throw new Error('invalid signed axis');
        if (forward_axis !== null && up_axis[1] === forward_axis[1])
            throw new Error('forward and up must be perpendicular');
        this.definition_hash = fingerprints[`${up_axis}|${forward_axis ?? 'none'}`];
        Object.freeze(this);
    }
    static preset(name) {
        if (!Object.prototype.hasOwnProperty.call(presets, name))
            throw new Error('unknown coordinate preset');
        const [up, forward] = presets[name];
        return new Convention(up, forward);
    }
}
export class Frame {
    domain;
    namespace;
    authority;
    frame_id;
    convention;
    directions;
    dirs;
    axes;
    constructor(domain, namespace, authority, frame_id, convention) {
        this.domain = domain;
        this.namespace = namespace;
        this.authority = authority;
        this.frame_id = frame_id;
        this.convention = convention;
        if (!Number.isInteger(domain) || domain < 0 || domain > 0xffffffff)
            throw new Error('domain must be a u32');
        if ([namespace, authority, frame_id].some(s => typeof s !== 'string' || !s || s.includes('\0')))
            throw new Error('invalid frame identity');
        if (!(convention instanceof Convention))
            throw new Error('expected Convention');
        this.directions = this.dirs = new Directions(this);
        this.axes = new Axes(this);
        Object.freeze(this);
    }
    equals(other) {
        return other instanceof Frame && this.domain === other.domain && this.namespace === other.namespace && this.authority === other.authority && this.frame_id === other.frame_id && this.convention.up_axis === other.convention.up_axis && this.convention.forward_axis === other.convention.forward_axis;
    }
}
export class FrameVector {
    frame;
    components;
    constructor(frame, components) {
        this.frame = frame;
        if (!(frame instanceof Frame) || components.length !== 3 || !components.every(Number.isFinite))
            throw new Error('expected frame and three finite components');
        this.components = Object.freeze(components.map(n => n === 0 ? 0 : n));
        Object.freeze(this);
    }
    expressed_in(target) {
        if (!this.frame.equals(target))
            throw new UnsupportedTransform('cross-frame expression requires an explicit time-valid transform');
        return this;
    }
}
export class Axes {
    frame;
    constructor(frame) {
        this.frame = frame;
        Object.freeze(this);
    }
    get X() { return new FrameVector(this.frame, [1, 0, 0]); }
    get Y() { return new FrameVector(this.frame, [0, 1, 0]); }
    get Z() { return new FrameVector(this.frame, [0, 0, 1]); }
}
export class Directions {
    frame;
    constructor(frame) {
        this.frame = frame;
        Object.freeze(this);
    }
    resolve(name) {
        const c = this.frame.convention;
        const up = axisVectors[c.up_axis];
        let v;
        if (name === 'UP' || name === 'DOWN')
            v = up;
        else {
            if (c.forward_axis === null)
                throw new UndefinedDirection('frame has no forward heading');
            const f = axisVectors[c.forward_axis];
            v = (name === 'FORWARD' || name === 'BACKWARD') ? f : [up[1] * f[2] - up[2] * f[1], up[2] * f[0] - up[0] * f[2], up[0] * f[1] - up[1] * f[0]];
        }
        if (['BACKWARD', 'RIGHT', 'DOWN'].includes(name))
            v = v.map(n => -n);
        return new FrameVector(this.frame, v);
    }
    get FORWARD() { return this.resolve('FORWARD'); }
    get BACKWARD() { return this.resolve('BACKWARD'); }
    get LEFT() { return this.resolve('LEFT'); }
    get RIGHT() { return this.resolve('RIGHT'); }
    get UP() { return this.resolve('UP'); }
    get DOWN() { return this.resolve('DOWN'); }
    get F() { return this.FORWARD; }
    get B() { return this.BACKWARD; }
    get L() { return this.LEFT; }
    get R() { return this.RIGHT; }
    get U() { return this.UP; }
    get D() { return this.DOWN; }
}
function transpose(a) { return [0, 1, 2].map(i => [0, 1, 2].map(j => a[j][i])); }
function multiply(a, b) { return [0, 1, 2].map(i => [0, 1, 2].map(j => [0, 1, 2].reduce((s, k) => s + a[i][k] * b[k][j], 0))); }
function finite(value, size) {
    if (value.length !== size || !value.every(Number.isFinite))
        throw new Error('expected finite numeric components');
    return [...value];
}
function normalize(value) {
    const input = finite(value, 4), scale = Math.max(...input.map(Math.abs));
    if (scale === 0)
        throw new Error('zero quaternion');
    const q = input.map(v => v / scale), norm = Math.hypot(...q), sign = q[3] < 0 ? -1 : 1;
    return q.map(v => v / norm * sign || 0);
}
export class BasisChange {
    matrix;
    constructor(source, target) {
        const basis = (c) => {
            if (c.forward_axis === null)
                throw new UndefinedDirection('basis conversion requires a heading');
            const f = axisVectors[c.forward_axis], u = axisVectors[c.up_axis];
            const l = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]];
            return transpose([f, l, u]);
        };
        this.matrix = Object.freeze(multiply(basis(target), transpose(basis(source))).map(row => Object.freeze(row)));
        Object.freeze(this);
    }
    vector(value) {
        const v = finite(value, 3);
        return Object.freeze(finite(this.matrix.map(row => row.reduce((s, n, j) => s + n * v[j], 0)), 3).map(n => n || 0));
    }
    /** Re-express child-to-parent active rotation as C_parent R C_child^-1; xyzw. */
    quaternion(child, value) {
        const [x, y, z, w] = normalize(value);
        const r = multiply(multiply(this.matrix, [
            [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
            [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
            [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]
        ]), transpose(child.matrix));
        const trace = r[0][0] + r[1][1] + r[2][2];
        let q;
        if (trace > 0) {
            const s = Math.sqrt(trace + 1) * 2;
            q = [(r[2][1] - r[1][2]) / s, (r[0][2] - r[2][0]) / s, (r[1][0] - r[0][1]) / s, s / 4];
        }
        else {
            const i = r[0][0] > r[1][1] && r[0][0] > r[2][2] ? 0 : r[1][1] > r[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3;
            const s = Math.sqrt(Math.max(0, 1 + r[i][i] - r[j][j] - r[k][k])) * 2;
            q = [0, 0, 0, 0];
            q[i] = s / 4;
            q[j] = (r[i][j] + r[j][i]) / s;
            q[k] = (r[i][k] + r[k][i]) / s;
            q[3] = (r[k][j] - r[j][k]) / s;
        }
        return Object.freeze(normalize(q));
    }
    /** 3x3 vector covariance, not a pose/Euler-angle covariance converter. */
    vector_covariance(value) {
        if (value.length !== 3)
            throw new Error('expected 3x3 covariance');
        const result = multiply(multiply(this.matrix, value.map(row => finite(row, 3))), transpose(this.matrix));
        return Object.freeze(result.map(row => Object.freeze(finite(row, 3))));
    }
}
