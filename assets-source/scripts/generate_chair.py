"""Articulated dental unit with contoured upholstery and instrument console."""
import math
import bmesh, bpy
from mathutils import Vector
from lib import *
from create_materials import simple, champagne


def pivot(o, p):
    """Move the object origin to p (keeps world placement)."""
    apply_transform(o)
    for v in o.data.vertices:
        v.co -= Vector(p)
    o.location = p
    return o


def child(o, parent):
    bpy.context.view_layer.update()
    o.parent = parent
    o.matrix_parent_inverse = parent.matrix_world.inverted()


def cyl(name, r, h, loc, mat, seg=48, rb=0.02, rot=(0, 0, 0)):
    o = lathe(name, [(0.001, -h / 2), (r - rb, -h / 2), (r, -h / 2 + rb), (r, h / 2 - rb), (r - rb, h / 2), (0.001, h / 2)], seg=seg, cap=False)
    assign(o, mat)
    o.location, o.rotation_euler = loc, rot
    return o


# Loft the cushions through transverse sections: centre, half width and thickness.
def loft(name,rows,material,slope=0,offset=0):
    verts,faces=[],[]
    n=24
    def power(x):return math.copysign(abs(x)**.61,x)
    for x,z,w,h in rows:
        for i in range(n):
            a=2*math.pi*i/n
            y=power(math.cos(a))
            d=power(math.sin(a))*h+offset+.012*y*y
            verts.append((x+slope*d,w*y,z+d))
    for j in range(len(rows)-1):
        for i in range(n):
            k=j*n+i;l=j*n+(i+1)%n
            faces.append((k,l,l+n,k+n))
    faces.extend([tuple(range(n)),tuple(range(len(verts)-n,len(verts)))])
    o=assign(obj_from(name,verts,faces),material)
    sub=o.modifiers.new('Padded edges','SUBSURF');sub.levels=1
    apply_mods(o)
    return o


def build():
    rose = simple('Upholstery','#bc5876',rough=.48,noise_scale=85,bump=.12,coat=.07)
    white=simple('Pearl','#eeeae4',rough=.29,coat=.18)
    grey=simple('Chassis','#b5b3b4',rough=.36)
    dark=simple('Graphite','#34303a',rough=.4)
    wire=simple('Flexible rubber','#645e65',rough=.48)
    metal=simple('Steel','#c5c8cc',rough=.22,metal=.89)
    lens=simple('Optic','#fef9eb',rough=.12)
    lens.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=1
    def B(name,size,xyz,m=white,r=.03,angle=0):
        return box(name,size,xyz,bevel=min(r,min(size)*.46),seg=4,mat=m,rot=(0,angle,0))
    def C(name,r,h,pos,m=white,rot=(0,0,0)):
        return cyl(name,r,h,pos,m,seg=24,rb=min(.012,r*.25,h*.22),rot=rot)
    def T(name,pts,r,m=metal):
        return assign(tube(name,pts,r,seg=10),m)
    def hose(name,p,q,depth,bulge):
        if name=='Instrument line':
            x=p[0]+bulge
            mid=(x,-.95,depth)
            pts=bez(p,(x,-1.11,.67),(x,-1.22,depth),mid,16)
            pts+=bez(mid,(x,-.68,depth),(x,-.61,.63),q,16)[1:]
            return T(name,pts,.012,wire)
        mid=((p[0]+q[0])*.5+bulge,p[1]-.07,depth)
        pts=bez(p,(p[0]+.02,p[1]-.04,p[2]-.3),(mid[0]+.25,mid[1],depth),mid,14)
        pts+=bez(mid,(mid[0]-.28,mid[1],depth),(q[0]-.12,q[1],q[2]-.52),q,14)[1:]
        return T(name,pts,.011,wire)
    # Cast base, layered hydraulic shroud and pivot.
    for z,w,h,m in [(.036,.94,.065,dark),(.1,.96,.11,white),(.175,.81,.086,grey)]:
        B('BasePlate',(1.7,w,h),(-.02,0,z),m,.08)
    B('Lift housing',(.87,.67,.26),(.12,0,.30),white,.11)
    B('Lift arm',(.86,.53,.235),(-.12,0,.43),grey,.065,.43)
    B('Lift cover',(.73,.50,.17),(-.16,0,.52),white,.07,.4)
    for i in range(5): B('Vent',(.13,.012,.01),(.29,-.334,.265+i*.022),wire)
    C('Hydraulic ram',.155,.22,(-.29,0,.59),metal)
    B('Seat support',(.99,.67,.135),(-.03,0,.665),white,.05)
    seat=[(-.59,.80,.31,.04),(-.56,.8,.394,.084),(-.36,.795,.44,.105),(.03,.835,.451,.11),(.31,.928,.447,.113),(.47,.944,.425,.108),(.66,.891,.39,.098),(1.25,.636,.326,.079),(1.44,.596,.302,.075),(1.495,.586,.272,.052),(1.5,.584,.245,.022)]
    loft('Seat_Cushion',seat,rose)
    loft('Seat_shell',[(x,z,w*.99,h*.55) for x,z,w,h in seat],white,offset=-.126)
    backrows=[(-1.32,1.636,.235,.024),(-1.30,1.62,.326,.047),(-1.215,1.537,.386,.056),(-.975,1.237,.407,.067),(-.794,1.08,.362,.083),(-.634,.93,.337,.072),(-.525,.806,.33,.062),(-.51,.78,.28,.021)]
    back=pivot(loft('Chair_Back',backrows,rose,1),(-.53,0,.775))
    child(loft('Pearl back',[(x,z,w*.98,h*.72) for x,z,w,h in backrows],white,1,-.094),back)
    child(B('Adjustable neck',(.43,.14,.047),(-1.391,0,1.653),metal,.013,.82),back)
    head=pivot(B('Chair_Headrest',(.337,.438,.142),(-1.458,0,1.814),rose,.07,.86),(-1.38,0,1.69))
    child(B('Head shell',(.345,.45,.08),(-1.527,0,1.751),white,.038,.86),head)
    child(head,back)
    for side in (-1,1):
        y=.457*side
        C('Hinge',.108,.085,(-.525,y,.794),grey,(1.571,0,0))
        C('Hinge trim',.071,.09,(-.525,y,.794),white,(1.571,0,0))
        T('Arm support',bez((-.525,y,.8),(-.64,y,1.26),(-.32,y,1.18),(.028,y,1.18),16),.037,dark)
        B('Arm pad',(.58,.124,.072),(-.192,y,1.195),dark,.035)
    # Water station, porcelain bowl, faucet and assistant suction.
    B('Water unit',(.65,.41,1.12),(-.36,.712,.77),white,.12)
    B('Service hatch',(.5,.02,.81),(-.36,.922,.73),grey,.01)
    C('Bowl base',.115,.12,(-.42,.626,1.345),metal)
    assign(lathe('Porcelain bowl',[(.005,1.36),(.13,1.38),(.215,1.486),(.215,1.51),(.2,1.523),(.175,1.478),(.06,1.425),(.005,1.422)],48),white).location=(-.42,.626,0)
    T('Tap',bez((-.65,.8,1.27),(-.65,.8,1.85),(-.46,.65,1.73),(-.46,.65,1.62),18),.017)
    for i in range(2):
        x=-.76-i*.092
        C('Suction',.032,.36,(x,.62,1.22),white)
        T('Tip',[(x,.62,1.38),(x,.62,1.495),(x+.063,.62,1.54)],.015)
        hose('Suction hose',(x,.62,1.04),(-.65,.76,.93),.34+i*.08,-.04)
    # Counterbalanced light with moving yoke.
    C('Mast',.044,1.19,(-.2,.8,1.907),white)
    C('Collar',.069,.139,(-.2,.8,2.46),grey)
    arm=pivot(B('Lamp_Arm',(.93,.099,.115),(-.627,.8,2.49),white),(-.2,.8,2.49))
    def mount(o):child(o,arm)
    mount(C('Elbow',.067,.218,(-1.07,.8,2.5),grey))
    mount(B('Boom',(.101,.865,.113),(-1.07,.41,2.554),white))
    mount(C('Light swivel',.053,.204,(-1.07,.005,2.504),metal))
    mount(T('Yoke',bez((-1.07,.005,2.43),(-1.07,.005,2.24),(-.932,.005,2.325),(-.9,.005,2.228),12),.035,white))
    lamp=pivot(B('Lamp_Head',(.157,.449,.235),(-.86,0,2.19),white,.07,.84),(-.9,.005,2.228))
    mount(lamp)
    child(B('Reflector',(.045,.405,.195),(-.8,0,2.122),dark,.02,.84),lamp)
    for i in [-1,1]:
        child(C('Lens',.077,.05,(-.78,i*.098,2.10),lens,(0,2.41,0)),lamp)
        y=i*.226
        child(T('Handle',bez((-.92,y,2.246),(-.95,y*1.52,2.28),(-.74,y*1.52,2.06),(-.8,y,2.126),14),.016,metal),lamp)
    # Delivery console with four individual handpieces and return hoses.
    C('Console post',.045,1.08,(.385,-.706,.665),white)
    B('Post bracket',(.12,.54,.126),(.385,-.465,.186),grey)
    B('Console linkage',(.59,.092,.09),(.642,-.706,1.17),white)
    C('Tray pivot',.069,.134,(.921,-.706,1.174),grey)
    B('Console',(.65,.486,.158),(.96,-.715,1.302),white,.074)
    B('Tray lip',(.69,.529,.054),(.96,-.715,1.394),white,.026)
    B('Tray liner',(.632,.466,.023),(.96,-.715,1.424),grey)
    B('Controls',(.163,.032,.089),(1.151,-.956,1.308),dark)
    for i in range(4):
        x=.715+i*.104
        C('Dial',.018,.018,(1.098+i*.035,-.977,1.31),grey,(1.57,0,0))
        B('Holder',(.084,.17,.078),(x,-1,1.236),grey)
        C('Grip',.025,.244,(x,-1.061,1.197),metal,(.31,0,0))
        C('Coupling',.028,.055,(x,-1.03,1.085),white)
        T('Handpiece',[(x,-1.097,1.305),(x,-1.115,1.37),(x+.035,-1.123,1.405)],.012)
        C('Chuck',.019,.032,(x+.035,-1.123,1.405),metal,(1.57,0,0))
        hose('Instrument line',(x,-1.03,1.06),(.715+i*.104,-.61,1.232),.21+i*.033,.025)
    bpy.context.view_layer.update()
    for o in meshes():
        if o.parent is None:o.location.z-=1.24
    # Batch rigid fittings while keeping the four moving pivot hierarchies independent.
    rigid=[o for o in meshes() if o.parent is None and o.name not in ('Lamp_Arm','Chair_Back')]
    join(rigid,'Dental_Unit')
    return meshes()
