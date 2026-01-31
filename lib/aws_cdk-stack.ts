import { CfnEIP, CfnInternetGateway, CfnNatGateway, CfnRoute, CfnVPCGatewayAttachment, SubnetType, Vpc } from 'aws-cdk-lib/aws-ec2';
import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';
// import * as sqs from 'aws-cdk-lib/aws-sqs';

export class AwsCdkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);
    const vpc=new Vpc(this,"myVPC",{
      vpcName:"expenseTracker",
      cidr:"10.0.0.0/16",
      maxAzs:2,
      natGateways:2,
      createInternetGateway:false,
      subnetConfiguration:[
        {
          cidrMask:24,
          name:"public-subnet",
          subnetType: SubnetType.PUBLIC,
        },
        {
          cidrMask:24,
          name:"private-subnet",
          subnetType: SubnetType.PRIVATE_WITH_EGRESS,
        },
      
      ]
    });
    const internetGateway = new CfnInternetGateway(this, "InternetGateway");
    new CfnVPCGatewayAttachment(this, "MyUniqueVPCGatewayAttachment", {
      vpcId: vpc.vpcId,
      internetGatewayId: internetGateway.ref,
    }
    );
    const natGatewayOne = new CfnNatGateway(this, "NatGatewayOne",{
      subnetId: vpc.publicSubnets[0].subnetId,
      allocationId: new CfnEIP(this, 'EIPForNatGatewayOne').attrAllocationId,
    })
    const natGatewayTwo = new CfnNatGateway(this, "NatGatewayTwo",{
      subnetId: vpc.publicSubnets[0].subnetId,
      allocationId: new CfnEIP(this, 'EIPForNatGatewayTwo').attrAllocationId,
    })
    vpc.privateSubnets.forEach((subnet, index) => {
      new CfnRoute(this, `PrivateSubnetRoute${index}`, {
        routeTableId: subnet.routeTable.routeTableId,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: index === 0 ? natGatewayOne.ref : natGatewayTwo.ref,
      })
    });

    vpc.publicSubnets.forEach((subnet, index) => {
     new CfnRoute(this,`PublicRouteToInternetGateway-${index}`,{
      routeTableId:subnet.routeTable.routeTableId,
      destinationCidrBlock: '0.0.0.0/0',
      gatewayId: internetGateway.ref,
     }
     )

    });

    new cdk.CfnOutput(this, 'VPCIdOutput', {
      value: vpc.vpcId,
    exportName: 'VPCId',
    }
    )

    vpc.publicSubnets.forEach((subnet, index) => {
      new cdk.CfnOutput(this, `PublicSubnetIdOutput-${index}`, {
        value: subnet.subnetId,
        exportName: `PublicSubnet-${index}`,
      });
    });

    vpc.privateSubnets.forEach((subnet, index) => {

      new cdk.CfnOutput(this, `PrivateSubnetIdOutput-${index}`, {
        value: subnet.subnetId,
        exportName: `PrivateSubnet-${index}`,
      });
    });
    // The code that defines your stack goes here 

    // example resource
    // const queue = new sqs.Queue(this, 'AwsCdkQueue', {
    //   visibilityTimeout: cdk.Duration.seconds(300)
    // });
  }
}
